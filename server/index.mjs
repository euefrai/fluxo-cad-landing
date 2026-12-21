import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  activateLicenseOnCloud,
  approvePaymentOrder,
  banLicenseUser,
  blockCloudIp,
  changeAdminPasswordCloud,
  clearAuditLogs,
  connectFlexxAccountOnCloud,
  createAdminAccount,
  createCloudAnnouncement,
  createLicenseUser,
  createPaymentOrder,
  deleteAdminAccount,
  deleteAdminMessageFromUser,
  deleteCloudAnnouncement,
  deleteCloudExtension,
  deleteLicenseUser,
  deletePaymentOrder,
  disconnectCloudUserDevice,
  findLicenseOrderById,
  generateUniqueLicenseCode,
  getCentralPublicKeyPem,
  getCloudAdminTrackerOverview,
  getCloudHealthSummary,
  getDistributionSettings,
  getLatestOtaManifest,
  getMyAccountDevicesOnCloud,
  getOtaBundleLocalPath,
  grantCodeToLicenseUser,
  initCentralCloud,
  isCloudIpBlocked,
  listAdminAccounts,
  listAuditLogs,
  listCloudAnnouncements,
  listCloudExtensions,
  listConnectedOtaClients,
  listLicenseOrders,
  listLicenseUsers,
  listOtaReleases,
  loginAdminCloud,
  logoutAdminCloud,
  markUserAdminMessagesReadOnCloud,
  processPaymentWebhook,
  publishCloudOtaRelease,
  redeemLicenseCodeForFlexxOnCloud,
  registerAdminSseClient,
  registerOtaSseClient,
  rejectPaymentOrder,
  revokeAllOtherCloudAdminSessions,
  revokeCloudAdminSession,
  saveDistributionSettings,
  sendAdminMessageToUser,
  unbanLicenseUser,
  unblockCloudIp,
  updateLicenseUser,
  upsertCloudExtension,
  validateAdminSession,
  verifyHeartbeatOnCloud,
} from './centralCore.mjs';
import { LANDING_ROOT } from './storage.mjs';

const DIST_DIR = path.join(LANDING_ROOT, 'dist');
const PORT = Number(process.env.PORT || 5180);
const MAX_BODY_BYTES = 45 * 1024 * 1024; // Suporta upload de pacotes OTA .bundle.gz

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg']);

// Rate-limiter leve em memória contra força bruta em login admin, ativação de código e pedidos
const rateBuckets = new Map();
function getClientIp(req) {
  return (
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}
function checkRateLimit(scope, ip, maxHits, windowMs) {
  const now = Date.now();
  const key = `${scope}:${ip}`;
  const list = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxHits) {
    const oldest = list[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, list);
    return { allowed: false, retryAfterSec };
  }
  list.push(now);
  rateBuckets.set(key, list);
  if (rateBuckets.size > 4000) {
    for (const [k, arr] of rateBuckets.entries()) {
      if (arr.every((ts) => now - ts >= windowMs)) rateBuckets.delete(k);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function applyCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With, Accept, X-Admin-Token, X-Webhook-Secret'
  );
}

function sendJson(res, statusCode, payload) {
  applyCors(res);
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(body.length),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        reject(new Error('Corpo da requisição excede o limite permitido.'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function parseJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.length) return {};
  return JSON.parse(raw.toString('utf8'));
}

const STATIC_ASSET_EXT_RE =
  /\.(png|jpe?g|webp|gif|svg|ico|js|mjs|css|map|woff2?|ttf|eot|json|webmanifest|txt|xml)$/i;

function serveStaticLanding(req, res, pathname) {
  let cleanPath = '/';
  try {
    cleanPath = decodeURIComponent(pathname || '/');
  } catch {
    cleanPath = pathname || '/';
  }
  if (cleanPath === '/') cleanPath = '/index.html';

  let filePath = path.resolve(DIST_DIR, `.${cleanPath}`);
  if (!filePath.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Acesso negado.' });
    return;
  }

  let isFallbackSpa = false;
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // Nunca servir index.html (200 OK) para assets estáticos ausentes (evita envenenar cache de imagem/JS)
    if (STATIC_ASSET_EXT_RE.test(cleanPath)) {
      res.writeHead(404, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end('Asset não encontrado.');
      return;
    }
    filePath = path.join(DIST_DIR, 'index.html');
    isFallbackSpa = true;
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Fluxo CAD Cloud Central online. Execute "npm run build" para gerar dist/ da Landing Page.');
    return;
  }

  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const cacheControl = isFallbackSpa
    ? 'no-cache'
    : cleanPath.startsWith('/assets/')
      ? 'public, max-age=31536000, immutable'
      : cleanPath.startsWith('/screenshots/')
        ? 'public, max-age=3600'
        : 'no-cache';

  const headers = {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Accept-Ranges': 'bytes',
  };

  const acceptGzip = String(req.headers['accept-encoding'] || '').includes('gzip');
  const shouldGzip = acceptGzip && COMPRESSIBLE.has(ext);

  if (!shouldGzip) {
    headers['Content-Length'] = String(stat.size);
  }

  if (req.method === 'HEAD') {
    res.writeHead(200, headers);
    res.end();
    return;
  }

  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    }
    res.end();
  });

  if (shouldGzip) {
    headers['Content-Encoding'] = 'gzip';
    res.writeHead(200, headers);
    stream.pipe(zlib.createGzip()).pipe(res);
  } else {
    res.writeHead(200, headers);
    stream.pipe(res);
  }
}

async function startCloudServer() {
  await initCentralCloud();

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    applyCors(res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    // 1. Healthcheck do Render
    if (pathname === '/api/health' && req.method === 'GET') {
      sendJson(res, 200, getCloudHealthSummary());
      return;
    }

    // 2. Informações públicas de Checkout & Download (usadas pela Landing Page e pelos PCs Clientes)
    if (pathname === '/api/license/checkout-info' && req.method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        checkout: getDistributionSettings(),
        publicKeyPem: getCentralPublicKeyPem(),
        latestRelease: getLatestOtaManifest(),
      });
      return;
    }

    // 2.5. Avisos Globais dos Administradores (consumidos nos Lembretes de todos os PCs)
    if (pathname === '/api/announcements' && req.method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        announcements: listCloudAnnouncements(50),
      });
      return;
    }

    // 2.6. Catálogo Público Cloud da Fluxo Store (Extensões & Atualizações)
    if (pathname === '/api/cloud/extensions/catalog' && req.method === 'GET') {
      sendJson(res, 200, {
        ok: true,
        extensions: listCloudExtensions(),
        updatedAt: new Date().toISOString(),
      });
      return;
    }

    // 3. Licenciamento Remoto (Ativação, Heartbeat, Pedidos PIX)
    if (pathname === '/api/license/central-activate' && req.method === 'POST') {
      const ip = getClientIp(req);
      if (isCloudIpBlocked(ip)) {
        sendJson(res, 403, { ok: false, blocked: true, error: 'Este IP está bloqueado pela Central de Segurança.' });
        return;
      }
      const rl = checkRateLimit('activate', ip, 20, 5 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        sendJson(res, 429, {
          ok: false,
          error: `Muitas tentativas de ativação. Aguarde ${rl.retryAfterSec}s e tente novamente.`,
        });
        return;
      }
      try {
        const body = await parseJsonBody(req);
        const user = await activateLicenseOnCloud({
          ...body,
          ip,
          userAgent: String(req.headers['user-agent'] || ''),
        });
        sendJson(res, 200, { ok: true, user });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro na ativação.';
        const code = /outro computador|banida|suspensa|expirou/i.test(msg) ? 403 : 400;
        sendJson(res, code, { ok: false, error: msg });
      }
      return;
    }

    if (pathname === '/api/license/central-heartbeat' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const result = await verifyHeartbeatOnCloud({
          ...body,
          ip: getClientIp(req),
          userAgent: String(req.headers['user-agent'] || ''),
        });
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro no heartbeat.' });
      }
      return;
    }

    if (pathname === '/api/license/central-flexx-connect' && req.method === 'POST') {
      const ip = getClientIp(req);
      if (isCloudIpBlocked(ip)) {
        sendJson(res, 403, { ok: false, blocked: true, error: 'Este IP está bloqueado pela Central de Segurança.' });
        return;
      }
      try {
        const body = await parseJsonBody(req);
        const user = await connectFlexxAccountOnCloud({ ...body, ip });
        sendJson(res, 200, { ok: true, user });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao conectar Conta Flexx.' });
      }
      return;
    }

    if (pathname === '/api/license/central-flexx-redeem' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const user = await redeemLicenseCodeForFlexxOnCloud(body);
        sendJson(res, 200, { ok: true, user });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao resgatar código.' });
      }
      return;
    }

    if (pathname === '/api/license/central-messages-read' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        sendJson(res, 200, await markUserAdminMessagesReadOnCloud(body.userId || ''));
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro.' });
      }
      return;
    }

    if (pathname === '/api/license/my-devices' && req.method === 'POST') {
      try {
        const body = await parseJsonBody(req);
        const result = getMyAccountDevicesOnCloud(body);
        sendJson(res, 200, result);
      } catch (err) {
        sendJson(res, 403, {
          ok: false,
          error: err instanceof Error ? err.message : 'Não foi possível consultar os dispositivos da conta.',
        });
      }
      return;
    }

    if ((pathname === '/api/license/central-order' || pathname === '/api/license/order') && req.method === 'POST') {
      const rl = checkRateLimit('order', getClientIp(req), 15, 10 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        sendJson(res, 429, {
          ok: false,
          error: `Muitas solicitações enviadas. Aguarde ${rl.retryAfterSec}s.`,
        });
        return;
      }
      try {
        const body = await parseJsonBody(req);
        const order = await createPaymentOrder(body);
        sendJson(res, 200, { ok: true, order });
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao criar pedido.' });
      }
      return;
    }

    if (
      (pathname.startsWith('/api/license/central-order/') || pathname.startsWith('/api/license/order/')) &&
      req.method === 'GET'
    ) {
      const prefix = pathname.startsWith('/api/license/central-order/')
        ? '/api/license/central-order/'
        : '/api/license/order/';
      const id = decodeURIComponent(pathname.slice(prefix.length));
      const order = findLicenseOrderById(id);
      if (!order) {
        sendJson(res, 404, { ok: false, error: 'Pedido não encontrado.' });
        return;
      }
      sendJson(res, 200, { ok: true, order });
      return;
    }

    // 4. Webhooks de Pagamento Automático (preparados para Mercado Pago / Asaas / Kiwify / Custom)
    if (pathname.startsWith('/api/webhook/') && req.method === 'POST') {
      const gateway = pathname.slice('/api/webhook/'.length) || 'auto';
      try {
        const payload = await parseJsonBody(req);
        const authHeader = String(req.headers.authorization || '');
        const providedSecret =
          String(req.headers['x-webhook-secret'] || '').trim() ||
          String(req.headers['asaas-access-token'] || '').trim() ||
          (authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '') ||
          String(urlObj.searchParams.get('secret') || '').trim();
        const result = await processPaymentWebhook({ gateway, payload, providedSecret });
        sendJson(res, result.ok ? 200 : result.statusCode || 400, result);
      } catch (err) {
        sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro no webhook.' });
      }
      return;
    }

    // 5. Central OTA Pública (Manifesto, SSE Push em tempo real, Download .bundle.gz / Redirect GitHub Releases)
    if (pathname === '/api/ota/manifest' && req.method === 'GET') {
      const proto = String(req.headers['x-forwarded-proto'] || 'http');
      const publicUrl = String(process.env.CLOUD_PUBLIC_URL || `${proto}://${req.headers.host || 'localhost'}`).replace(
        /\/+$/,
        ''
      );
      sendJson(res, 200, {
        ok: true,
        manifest: getLatestOtaManifest(),
        centralUrls: [publicUrl],
      });
      return;
    }

    if (pathname === '/api/ota/events' && req.method === 'GET') {
      registerOtaSseClient(req, res, urlObj);
      return;
    }

    if (pathname.startsWith('/api/ota/download/') && req.method === 'GET') {
      const relId = decodeURIComponent(pathname.slice('/api/ota/download/'.length));
      const release = listOtaReleases().find((r) => r.releaseId === relId);
      if (release?.downloadUrl && !release.storedLocally) {
        res.writeHead(302, { Location: release.downloadUrl, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      const localPath = getOtaBundleLocalPath(relId);
      if (localPath) {
        const stat = fs.statSync(localPath);
        res.writeHead(200, {
          'Content-Type': 'application/gzip',
          'Content-Length': String(stat.size),
          'Content-Disposition': `attachment; filename="${path.basename(localPath)}"`,
          'Cache-Control': 'no-store',
        });
        fs.createReadStream(localPath).pipe(res);
        return;
      }
      if (release?.downloadUrl) {
        res.writeHead(302, { Location: release.downloadUrl, 'Cache-Control': 'no-store' });
        res.end();
        return;
      }
      sendJson(res, 404, { error: 'Pacote de atualização não encontrado.' });
      return;
    }

    // 6. Autenticação & API Completa Multi-Admin (/api/admin/*)
    if (pathname === '/api/admin/auth/login' && req.method === 'POST') {
      const ip = getClientIp(req);
      if (isCloudIpBlocked(ip)) {
        sendJson(res, 403, { ok: false, blocked: true, error: 'Este IP está bloqueado pela segurança da Central.' });
        return;
      }
      const rl = checkRateLimit('admin_login', ip, 10, 5 * 60 * 1000);
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec));
        sendJson(res, 429, {
          ok: false,
          error: `Muitas tentativas de login. Aguarde ${rl.retryAfterSec}s para tentar novamente.`,
        });
        return;
      }
      try {
        const body = await parseJsonBody(req);
        const result = await loginAdminCloud({
          ...body,
          ip,
          userAgent: String(body.userAgent || req.headers['user-agent'] || ''),
        });
        sendJson(res, result.ok ? 200 : 401, result);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Requisição inválida.' });
      }
      return;
    }

    if (pathname === '/api/admin/auth/status' && req.method === 'GET') {
      const auth = validateAdminSession(req.headers['x-admin-token']);
      sendJson(res, 200, {
        authenticated: Boolean(auth),
        admin: auth?.admin || null,
        isDefaultPassword: Boolean(auth?.admin?.isDefaultPassword),
      });
      return;
    }

    if (pathname === '/api/admin/auth/logout' && req.method === 'POST') {
      await logoutAdminCloud(req.headers['x-admin-token']);
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname.startsWith('/api/admin/')) {
      const token = String(req.headers['x-admin-token'] || urlObj.searchParams.get('token') || '');
      const auth = validateAdminSession(token);
      if (!auth) {
        sendJson(res, 401, {
          ok: false,
          error: 'Sessão de administrador inválida ou expirada.',
          adminAuthRequired: true,
        });
        return;
      }
      const actorLabel = auth.admin.username || auth.admin.name || 'Admin';

      if (pathname === '/api/admin/events' && req.method === 'GET') {
        registerAdminSseClient(req, res, auth.admin, auth.session?.sessionId || '');
        return;
      }

      // Rastreador Cloud de Dispositivos & Sessões Admin (/api/admin/tracker/*)
      if (pathname === '/api/admin/tracker/overview' && req.method === 'GET') {
        sendJson(res, 200, getCloudAdminTrackerOverview(token));
        return;
      }

      if (pathname === '/api/admin/tracker/sessions/revoke-others' && req.method === 'POST') {
        try {
          sendJson(res, 200, await revokeAllOtherCloudAdminSessions(token, actorLabel));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao revogar sessões.' });
        }
        return;
      }

      const cloudAdmRevoke = pathname.match(/^\/api\/admin\/tracker\/sessions\/([^/]+)\/revoke$/);
      if (cloudAdmRevoke && req.method === 'POST') {
        try {
          sendJson(
            res,
            200,
            await revokeCloudAdminSession(decodeURIComponent(cloudAdmRevoke[1]), actorLabel)
          );
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao desconectar sessão.' });
        }
        return;
      }

      const cloudUserDisc = pathname.match(/^\/api\/admin\/tracker\/user-devices\/([^/]+)\/disconnect$/);
      if (cloudUserDisc && req.method === 'POST') {
        try {
          sendJson(
            res,
            200,
            await disconnectCloudUserDevice(decodeURIComponent(cloudUserDisc[1]), actorLabel)
          );
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao desconectar dispositivo.' });
        }
        return;
      }

      if (pathname === '/api/admin/tracker/block-ip' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          sendJson(res, 200, await blockCloudIp({ ip: body.ip, reason: body.reason, actorName: actorLabel }));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao bloquear IP.' });
        }
        return;
      }

      if (pathname === '/api/admin/tracker/unblock-ip' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          sendJson(res, 200, await unblockCloudIp({ ip: body.ip, actorName: actorLabel }));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao desbloquear IP.' });
        }
        return;
      }

      if (pathname === '/api/admin/auth/password' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const result = await changeAdminPasswordCloud(
            auth.admin.id,
            body.currentPassword || '',
            body.newPassword || ''
          );
          sendJson(res, 200, result);
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao alterar senha.' });
        }
        return;
      }

      if (pathname === '/api/admin/users' && req.method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          users: listLicenseUsers(),
          orders: listLicenseOrders(),
          auditLogs: listAuditLogs(150),
          announcements: listCloudAnnouncements(50),
          admins: listAdminAccounts(),
          otaReleases: listOtaReleases(),
          connectedClients: listConnectedOtaClients(),
          settings: getDistributionSettings(),
          health: getCloudHealthSummary(),
          currentAdmin: auth.admin,
          isDefaultPassword: Boolean(auth.admin.isDefaultPassword),
        });
        return;
      }

      if (pathname === '/api/admin/announcements' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, announcements: listCloudAnnouncements(50) });
        return;
      }

      if (pathname === '/api/admin/announcements' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const announcement = await createCloudAnnouncement(body, actorLabel);
          sendJson(res, 200, { ok: true, announcement });
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro ao criar aviso.',
          });
        }
        return;
      }

      const annDeleteMatch = pathname.match(/^\/api\/admin\/announcements\/([^/]+)$/);
      if (annDeleteMatch && req.method === 'DELETE') {
        try {
          await deleteCloudAnnouncement(decodeURIComponent(annDeleteMatch[1]));
          sendJson(res, 200, { ok: true });
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro ao excluir aviso.',
          });
        }
        return;
      }

      if (pathname === '/api/admin/users' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const user = await createLicenseUser(body, actorLabel);
          sendJson(res, 200, { ok: true, user });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao criar usuário.' });
        }
        return;
      }

      if (pathname === '/api/admin/generate-code' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, code: generateUniqueLicenseCode() });
        return;
      }

      if (pathname === '/api/admin/settings' && req.method === 'PUT') {
        try {
          const body = await parseJsonBody(req);
          const settings = await saveDistributionSettings(body);
          sendJson(res, 200, { ok: true, settings });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao salvar configurações.' });
        }
        return;
      }

      if (pathname === '/api/admin/audit' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, logs: listAuditLogs(200) });
        return;
      }

      if (pathname === '/api/admin/audit' && req.method === 'DELETE') {
        await clearAuditLogs();
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/api/admin/accounts' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, admins: listAdminAccounts() });
        return;
      }

      if (pathname === '/api/admin/accounts' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const admin = await createAdminAccount(body);
          sendJson(res, 200, { ok: true, admin });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao criar admin.' });
        }
        return;
      }

      const adminAccMatch = pathname.match(/^\/api\/admin\/accounts\/([^/]+)$/);
      if (adminAccMatch && req.method === 'DELETE') {
        try {
          await deleteAdminAccount(decodeURIComponent(adminAccMatch[1]), auth.admin.id);
          sendJson(res, 200, { ok: true });
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao remover admin.' });
        }
        return;
      }

      if (pathname === '/api/admin/ota/releases' && req.method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          releases: listOtaReleases(),
          connectedClients: listConnectedOtaClients(),
        });
        return;
      }

      if (pathname === '/api/admin/ota/publish' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const result = await publishCloudOtaRelease(body, actorLabel);
          sendJson(res, 200, result);
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro ao publicar atualização OTA na nuvem.',
          });
        }
        return;
      }

      // Gestão Cloud do Catálogo de Extensões (Fluxo Store)
      if (pathname === '/api/admin/extensions' && req.method === 'GET') {
        sendJson(res, 200, { ok: true, extensions: listCloudExtensions() });
        return;
      }

      if (pathname === '/api/admin/extensions' && req.method === 'POST') {
        try {
          const body = await parseJsonBody(req);
          const item = await upsertCloudExtension(body, actorLabel);
          sendJson(res, 200, { ok: true, extension: item });
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro ao publicar extensão na nuvem.',
          });
        }
        return;
      }

      const cloudExtMatch = pathname.match(/^\/api\/admin\/extensions\/([^/]+)$/);
      if (cloudExtMatch && req.method === 'DELETE') {
        try {
          const out = await deleteCloudExtension(decodeURIComponent(cloudExtMatch[1]));
          sendJson(res, 200, out);
        } catch (err) {
          sendJson(res, 400, {
            ok: false,
            error: err instanceof Error ? err.message : 'Erro ao remover extensão da nuvem.',
          });
        }
        return;
      }

      const userMsgDeleteMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/messages\/([^/]+)$/);
      if (userMsgDeleteMatch && req.method === 'DELETE') {
        try {
          const targetId = decodeURIComponent(userMsgDeleteMatch[1]);
          const msgId = decodeURIComponent(userMsgDeleteMatch[2]);
          sendJson(res, 200, await deleteAdminMessageFromUser(targetId, msgId));
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro ao remover recado.' });
        }
        return;
      }

      const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)(?:\/(ban|unban|messages|grant-code))?$/);
      if (userMatch) {
        const targetId = decodeURIComponent(userMatch[1]);
        const sub = userMatch[2] || '';
        try {
          if (!sub && req.method === 'PUT') {
            const body = await parseJsonBody(req);
            sendJson(res, 200, { ok: true, user: await updateLicenseUser(targetId, body, actorLabel) });
            return;
          }
          if (!sub && req.method === 'DELETE') {
            sendJson(res, 200, await deleteLicenseUser(targetId, actorLabel));
            return;
          }
          if (sub === 'ban' && req.method === 'POST') {
            const body = await parseJsonBody(req);
            sendJson(res, 200, { ok: true, user: await banLicenseUser(targetId, body, actorLabel) });
            return;
          }
          if (sub === 'unban' && req.method === 'POST') {
            sendJson(res, 200, { ok: true, user: await unbanLicenseUser(targetId, actorLabel) });
            return;
          }
          if (sub === 'messages' && req.method === 'POST') {
            const body = await parseJsonBody(req);
            sendJson(res, 200, await sendAdminMessageToUser(targetId, body, actorLabel));
            return;
          }
          if (sub === 'grant-code' && req.method === 'POST') {
            const body = await parseJsonBody(req);
            sendJson(res, 200, await grantCodeToLicenseUser(targetId, body, actorLabel));
            return;
          }
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro no usuário.' });
          return;
        }
      }

      const orderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)(?:\/(approve|reject))?$/);
      if (orderMatch) {
        const targetId = decodeURIComponent(orderMatch[1]);
        const sub = orderMatch[2] || '';
        try {
          if (sub === 'approve' && req.method === 'POST') {
            sendJson(res, 200, { ok: true, ...(await approvePaymentOrder(targetId, actorLabel)) });
            return;
          }
          if (sub === 'reject' && req.method === 'POST') {
            sendJson(res, 200, { ok: true, order: await rejectPaymentOrder(targetId) });
            return;
          }
          if (!sub && req.method === 'DELETE') {
            sendJson(res, 200, await deletePaymentOrder(targetId));
            return;
          }
        } catch (err) {
          sendJson(res, 400, { ok: false, error: err instanceof Error ? err.message : 'Erro no pedido.' });
          return;
        }
      }

      sendJson(res, 404, { ok: false, error: 'Endpoint administrativo não encontrado.' });
      return;
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { ok: false, error: `Rota API não encontrada: ${pathname}` });
      return;
    }

    // 7. Landing Page SPA (dist/)
    serveStaticLanding(req, res, pathname);
  });

  server.listen(PORT, '0.0.0.0', () => {
    const h = getCloudHealthSummary();
    console.log('');
    console.log('==================================================================');
    console.log('  FLUXO CAD — LANDING PAGE + CENTRAL NA NUVEM (RENDER READY)');
    console.log('==================================================================');
    console.log(`  URL Local  : http://localhost:${PORT}`);
    console.log(`  Persistência: ${h.storageMode === 'postgres' ? 'PostgreSQL (Nuvem)' : 'Disco Local (fallback)'}`);
    console.log(`  Webhook    : ${h.webhookEnabled ? 'ATIVO' : 'Preparado (defina WEBHOOK_SECRET)'}`);
    console.log('==================================================================');
    console.log('');
  });
}

startCloudServer().catch((err) => {
  console.error('[CLOUD CENTRAL] Falha crítica:', err);
  process.exit(1);
});
