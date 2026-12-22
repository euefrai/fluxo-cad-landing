import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  clearCollection,
  CLOUD_OTA_DIR,
  deleteItem,
  getItem,
  getMetaValue,
  getStorageInfo,
  initStorage,
  listItems,
  putItem,
  setMetaValue,
} from './storage.mjs';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_FEATURES = Object.freeze({
  jarvis: true,
  exocad: true,
  pcSearch: true,
  ota: true,
});

// Clientes conectados via SSE (PCs Fluxo CAD e painéis Admin abertos)
const otaClients = new Map(); // id -> { res, hostname, version, ip, connectedAt, machineId, location }
const adminClients = new Map(); // id -> { res, adminName, sessionId, connectedAt }

// Cache em memória de geolocalização por IP público (24h)
const cloudGeoCache = new Map();
const CLOUD_GEO_TTL_MS = 24 * 60 * 60 * 1000;

function normalizeCloudIp(raw) {
  let ip = String(raw || '').trim();
  if (ip.includes(',')) ip = ip.split(',')[0].trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  if (ip === '::1') ip = '127.0.0.1';
  return ip || '0.0.0.0';
}

function isPrivateCloudIp(ipRaw) {
  const ip = normalizeCloudIp(ipRaw);
  if (!ip || ip === '127.0.0.1' || ip === '0.0.0.0' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  return false;
}

function parseCloudUserAgent(uaRaw, hostnameRaw = '') {
  const ua = String(uaRaw || '');
  const hostname = String(hostnameRaw || '').trim();
  let os = 'Sistema';
  if (/windows nt 10\.0|win64|windows/i.test(ua)) os = 'Windows';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/iphone/i.test(ua)) os = 'iOS (iPhone)';
  else if (/ipad/i.test(ua)) os = 'iPadOS';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Navegador';
  if (/fluxo\s*cad\s*desktop|electron/i.test(ua)) browser = 'Fluxo CAD Desktop';
  else if (/edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome\//i.test(ua)) browser = 'Google Chrome';
  else if (/firefox\//i.test(ua)) browser = 'Firefox';
  else if (/safari\//i.test(ua)) browser = 'Safari';
  else if (/node|undici/i.test(ua)) browser = 'Cliente API';

  let deviceType = 'desktop';
  if (/iphone|android.*mobile|mobile/i.test(ua)) deviceType = 'mobile';
  else if (/ipad|tablet/i.test(ua)) deviceType = 'tablet';

  const label = hostname ? `${hostname} (${browser})` : `${os} • ${browser}`;
  return { os, browser, deviceType, label };
}

function defaultCloudLocation(ip) {
  if (isPrivateCloudIp(ip)) {
    return {
      label: 'Rede Privada / Local',
      city: '',
      region: '',
      country: '',
      countryCode: '',
      isp: '',
      timezone: '',
      lat: null,
      lon: null,
    };
  }
  return {
    label: `IP ${ip}`,
    city: '',
    region: '',
    country: '',
    countryCode: '',
    isp: '',
    timezone: '',
    lat: null,
    lon: null,
  };
}

async function resolveCloudIpGeo(ipRaw, timeoutMs = 1400) {
  const ip = normalizeCloudIp(ipRaw);
  if (isPrivateCloudIp(ip) || process.env.FLUXO_DISABLE_GEO_LOOKUP === '1') {
    return defaultCloudLocation(ip);
  }
  const cached = cloudGeoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) return cached.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'FluxoCAD-CloudTracker/2.5' },
    });
    if (!resp.ok) return defaultCloudLocation(ip);
    const j = await resp.json();
    if (!j || j.success === false) return defaultCloudLocation(ip);
    const city = String(j.city || '').trim();
    const region = String(j.region_code || j.region || '').trim();
    const country = String(j.country || '').trim();
    const countryCode = String(j.country_code || '').trim();
    const isp = String(j.connection?.isp || j.connection?.org || '').trim();
    const parts = [city, region, country].filter(Boolean);
    const data = {
      label: parts.length ? parts.join(', ') : `IP ${ip}`,
      city,
      region,
      country,
      countryCode,
      isp,
      timezone: String(j.timezone?.id || '').trim(),
      lat: typeof j.latitude === 'number' ? j.latitude : null,
      lon: typeof j.longitude === 'number' ? j.longitude : null,
    };
    cloudGeoCache.set(ip, { data, expiresAt: Date.now() + CLOUD_GEO_TTL_MS });
    return data;
  } catch {
    return defaultCloudLocation(ip);
  } finally {
    clearTimeout(timer);
  }
}

function makeSessionPublicId(token) {
  return `cadm-${crypto.createHash('sha256').update(String(token || '')).digest('hex').slice(0, 14)}`;
}

export function isCloudIpBlocked(ipRaw) {
  const ip = normalizeCloudIp(ipRaw);
  if (isPrivateCloudIp(ip)) return false;
  return Boolean(getItem('blocked_ips', ip));
}

export async function blockCloudIp({ ip, reason = 'Bloqueado pelo administrador', actorName = 'Admin' } = {}) {
  const cleanIp = normalizeCloudIp(ip);
  if (!cleanIp || cleanIp === '0.0.0.0' || isPrivateCloudIp(cleanIp)) {
    throw new Error('Informe um endereço IP público válido para bloquear.');
  }
  const location = await resolveCloudIpGeo(cleanIp, 1200);
  const now = new Date().toISOString();
  const entry = {
    ip: cleanIp,
    reason: String(reason || 'Bloqueado pelo administrador').slice(0, 200),
    blockedBy: String(actorName || 'Admin'),
    location,
    blockedAt: now,
  };
  await putItem('blocked_ips', cleanIp, entry);

  // Encerra sessões admin ativas vindas desse IP
  let revokedSessions = 0;
  for (const sess of listItems('admin_sessions')) {
    if (normalizeCloudIp(sess.ip) === cleanIp) {
      await deleteItem('admin_sessions', sess.token);
      if (sess.sessionId) {
        const hist = getItem('admin_login_history', sess.sessionId);
        if (hist) {
          await putItem('admin_login_history', sess.sessionId, {
            ...hist,
            status: 'revoked',
            revokedAt: now,
            revokedBy: actorName,
          });
        }
      }
      revokedSessions += 1;
    }
  }
  for (const [id, c] of adminClients.entries()) {
    if (normalizeCloudIp(c.ip) === cleanIp) {
      try {
        c.res.write(`event: session_revoked\ndata: ${JSON.stringify({ reason: entry.reason })}\n\n`);
        c.res.end();
      } catch {
        // ignore
      }
      adminClients.delete(id);
    }
  }
  await logAuditEvent({
    eventType: 'ip_blocked',
    ip: cleanIp,
    detail: `[${actorName}] IP ${cleanIp} (${location.label}) bloqueado. Motivo: ${entry.reason}`,
  });
  return { ok: true, blocked: entry, revokedSessions };
}

export async function unblockCloudIp({ ip, actorName = 'Admin' } = {}) {
  const cleanIp = normalizeCloudIp(ip);
  if (!cleanIp) throw new Error('IP inválido.');
  await deleteItem('blocked_ips', cleanIp);
  await logAuditEvent({
    eventType: 'ip_unblocked',
    ip: cleanIp,
    detail: `[${actorName}] IP ${cleanIp} desbloqueado.`,
  });
  return { ok: true, ip: cleanIp };
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), String(salt), 32).toString('hex');
}

function verifyHash(password, salt, expectedHex) {
  if (!password || !salt || !expectedHex) return false;
  try {
    const derived = hashPassword(password, salt);
    const a = Buffer.from(expectedHex, 'hex');
    const b = Buffer.from(derived, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

function broadcastOtaEvent(eventName, payload) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const [id, info] of otaClients.entries()) {
    try {
      info.res.write(frame);
    } catch {
      otaClients.delete(id);
    }
  }
  for (const [id, info] of adminClients.entries()) {
    try {
      info.res.write(frame);
    } catch {
      adminClients.delete(id);
    }
  }
}

export function registerOtaSseClient(req, res, urlObj) {
  const id = crypto.randomUUID();
  const hostname = String(urlObj.searchParams.get('hostname') || 'PC Cliente').slice(0, 60);
  const version = String(urlObj.searchParams.get('version') || '?').slice(0, 30);
  const machineId = String(urlObj.searchParams.get('machineId') || '').slice(0, 40);
  const ip =
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    req.socket?.remoteAddress ||
    '';

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'X-Accel-Buffering': 'no',
  });

  const latest = getLatestOtaManifest();
  res.write(
    `event: hello\ndata: ${JSON.stringify({
      ok: true,
      centralHostname: 'Fluxo CAD Cloud (Render)',
      latest,
    })}\n\n`
  );

  otaClients.set(id, {
    id,
    res,
    hostname,
    version,
    machineId,
    ip: normalizeCloudIp(ip),
    location: defaultCloudLocation(normalizeCloudIp(ip)),
    connectedAt: new Date().toISOString(),
  });
  void resolveCloudIpGeo(ip, 1800).then((loc) => {
    const entry = otaClients.get(id);
    if (entry) entry.location = loc;
  });
  broadcastOtaEvent('ota_clients_changed', { count: otaClients.size });

  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(ping);
      otaClients.delete(id);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(ping);
    otaClients.delete(id);
    broadcastOtaEvent('ota_clients_changed', { count: otaClients.size });
  });
}

export function registerAdminSseClient(req, res, adminAccount, sessionId = '') {
  const id = crypto.randomUUID();
  const ip = normalizeCloudIp(
    String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket?.remoteAddress || ''
  );
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'Access-Control-Allow-Origin': '*',
    'X-Accel-Buffering': 'no',
  });
  res.write(
    `event: connected\ndata: ${JSON.stringify({
      ok: true,
      admin: adminAccount?.username || 'admin',
      sessionId,
      connectedClients: otaClients.size,
    })}\n\n`
  );
  adminClients.set(id, {
    id,
    res,
    adminName: adminAccount?.name || 'Admin',
    sessionId: String(sessionId || ''),
    ip,
    connectedAt: new Date().toISOString(),
  });
  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(ping);
      adminClients.delete(id);
    }
  }, 25000);
  req.on('close', () => {
    clearInterval(ping);
    adminClients.delete(id);
  });
}

export function listConnectedOtaClients() {
  return Array.from(otaClients.values()).map(
    ({ id, hostname, version, machineId, ip, location, connectedAt }) => ({
      id,
      hostname,
      version,
      machineId,
      ip,
      location: location || defaultCloudLocation(ip),
      connectedAt,
    })
  );
}

// =========================================================================
// INICIALIZAÇÃO: CHAVES ED25519 + MULTI-ADMIN INICIAL
// =========================================================================
export async function initCentralCloud() {
  await initStorage();

  // Garante par de chaves Ed25519 persistido na nuvem
  if (!getMetaValue('ed25519_priv_pem', '')) {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
    await setMetaValue('ed25519_priv_pem', privateKey.export({ type: 'pkcs8', format: 'pem' }).toString());
    await setMetaValue('ed25519_pub_pem', publicKey.export({ type: 'spki', format: 'pem' }).toString());
  }

  // Garante ao menos 1 conta Super Admin inicial
  const admins = listItems('admin_accounts');
  if (admins.length === 0) {
    const envPw = String(process.env.ADMIN_MASTER_PASSWORD || '').trim();
    const initialPw = envPw || 'admin123';
    const salt = crypto.randomBytes(16).toString('hex');
    const now = new Date().toISOString();
    await putItem('admin_accounts', 'admin-master', {
      id: 'admin-master',
      username: 'admin',
      name: 'Administrador Principal',
      role: 'superadmin',
      active: true,
      isDefaultPassword: !envPw,
      pwSalt: salt,
      pwHash: hashPassword(initialPw, salt),
      createdAt: now,
      updatedAt: now,
    });
  }

  // Garante release OTA oficial v2.7.3 hospedada na CDN do GitHub Releases (GitOps)
  const existingReleases = listOtaReleases();
  const has273OrNewer = existingReleases.some((r) => {
    const v = String(r.version || '').replace(/^v/, '');
    return v === '2.7.3' || v.localeCompare('2.7.3', undefined, { numeric: true }) > 0;
  });
  if (!has273OrNewer) {
    await putItem('ota_releases', 'rel-2.7.3-github', {
      releaseId: 'rel-2.7.3-github',
      version: '2.7.3',
      notes:
        'v2.7.3: Entrega real de áudios da IA no WhatsApp (transcodificação nativa OGG/Opus 48kHz VoIP via ffmpeg-static + fallback OTA SHA-256, Baileys 7.2.4 com getMessage e confirmação real por <ack>, retry @lid/audio-mp4, seletor audioDeliveryMode e teste em 1 clique) + STT resiliente (MIME normalizado, timeout dinâmico 25s-45s, maxOutputTokens 2048 e fallback de cooldown) + Healthcheck ultrarrápido GET /api/health (<1ms antes da licença) + Rotação automática de logs, restart OTA limpo e SIGTERM no Electron + Limpeza segura de mídia órfã (pruneOrphanBotMedia) + Player de voz único sem sobreposição, botão Tentar novamente em falhas e ErrorBoundary com recuperação suave.',
      publishedAt: '2026-12-22T15:52:55.140Z',
      publishedBy: 'Fluxo CAD Release Pipeline',
      centralHostname: 'Fluxo CAD Cloud (Render)',
      fileCount: 85,
      sizeBytes: 1965017,
      sha256: 'af8e166a8557b51a874ea3f016be72be5fa462b8796a47ea437a890080fe71ea',
      downloadUrl:
        'https://github.com/euefrai/fluxo-cad-landing/releases/download/v2.7.3/fluxo-cad-ota-v2.7.3.bundle.gz',
      storedLocally: false,
      bundleFilename: 'fluxo-cad-ota-v2.7.3.bundle.gz',
    });
  }

  // Atualiza automaticamente o link do instalador oficial na landing page caso ainda aponte para versão antiga (< 2.0.0)
  const savedDist = getMetaValue('distribution_settings', null);
  if (savedDist && typeof savedDist === 'object') {
    const curVer = String(savedDist.installerVersion || '').replace(/^v/, '');
    const curUrl = String(savedDist.installerUrl || '');
    const isOfficialGithubUrl =
      !curUrl || curUrl.includes('github.com/euefrai/fluxo-cad-landing/releases/download/');
    if (
      isOfficialGithubUrl &&
      (!curVer || curVer.localeCompare('2.0.0', undefined, { numeric: true }) < 0)
    ) {
      await setMetaValue('distribution_settings', {
        ...savedDist,
        installerUrl:
          'https://github.com/euefrai/fluxo-cad-landing/releases/download/v2.0.0/FluxoCAD-Setup-2.0.0.exe',
        installerVersion: '2.0.0',
      });
    }
  }
}

export function getCentralPublicKeyPem() {
  return String(getMetaValue('ed25519_pub_pem', '') || '');
}

function signCentralCert(obj) {
  const privPem = getMetaValue('ed25519_priv_pem', '');
  if (!privPem) return '';
  try {
    const canonical = JSON.stringify({
      mode: String(obj.mode || 'user'),
      userId: String(obj.userId || ''),
      licenseCode: String(obj.licenseCode || ''),
      machineFingerprint: String(obj.machineFingerprint || ''),
      accessType: String(obj.accessType || 'lifetime'),
      expiresAt: String(obj.expiresAt || ''),
      status: String(obj.status || 'active'),
    });
    return crypto.sign(null, Buffer.from(canonical, 'utf8'), privPem).toString('base64');
  } catch {
    return '';
  }
}

// =========================================================================
// MULTI-ADMIN AUTH & GESTÃO DE ADMINISTRADORES
// =========================================================================
function sanitizeAdmin(a) {
  if (!a) return null;
  return {
    id: a.id,
    username: a.username,
    name: a.name,
    role: a.role || 'admin',
    active: a.active !== false,
    isDefaultPassword: Boolean(a.isDefaultPassword),
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

export function listAdminAccounts() {
  return listItems('admin_accounts')
    .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
    .map(sanitizeAdmin);
}

export async function loginAdminCloud({
  username = '',
  password = '',
  ip = '',
  userAgent = '',
  hostname = '',
} = {}) {
  const cleanPw = String(password || '');
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanIp = normalizeCloudIp(ip);
  const parsedUa = parseCloudUserAgent(userAgent, hostname);

  if (isCloudIpBlocked(cleanIp)) {
    return { ok: false, error: 'Este IP está bloqueado pela segurança da Central.' };
  }
  if (!cleanPw) return { ok: false, error: 'Informe a senha de administrador.' };

  const accounts = listItems('admin_accounts').filter((a) => a.active !== false);
  let matched = null;

  if (cleanUser) {
    const candidate = accounts.find((a) => String(a.username || '').toLowerCase() === cleanUser);
    if (candidate && verifyHash(cleanPw, candidate.pwSalt, candidate.pwHash)) {
      matched = candidate;
    }
  } else {
    // Compatibilidade com login rápido apenas por senha (Aba Oculta no app desktop)
    for (const acc of accounts) {
      if (verifyHash(cleanPw, acc.pwSalt, acc.pwHash)) {
        matched = acc;
        break;
      }
    }
  }

  const location = await resolveCloudIpGeo(cleanIp, 1200);
  const nowIso = new Date().toISOString();

  if (!matched) {
    const failId = `afail-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    await putItem('admin_failed_logins', failId, {
      id: failId,
      kind: 'admin_login_failed',
      severity: 'danger',
      username: cleanUser || '(não informado)',
      ip: cleanIp,
      location,
      os: parsedUa.os,
      browser: parsedUa.browser,
      deviceType: parsedUa.deviceType,
      deviceName: parsedUa.label,
      hostname: String(hostname || '').slice(0, 80),
      reason: 'Credenciais de administrador incorretas.',
      createdAt: nowIso,
    });
    const allFails = listItems('admin_failed_logins').sort((a, b) =>
      String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
    );
    if (allFails.length > 80) {
      for (const old of allFails.slice(80)) void deleteItem('admin_failed_logins', old.id);
    }
    return { ok: false, error: 'Credenciais de administrador incorretas.' };
  }

  const token = crypto.randomBytes(32).toString('hex');
  const sessionId = makeSessionPublicId(token);
  const now = Date.now();
  const expiresAt = new Date(now + ADMIN_SESSION_TTL_MS).toISOString();
  const sessRecord = {
    token,
    sessionId,
    adminId: matched.id,
    username: matched.username,
    name: matched.name,
    role: matched.role || 'admin',
    ip: cleanIp,
    location,
    os: parsedUa.os,
    browser: parsedUa.browser,
    deviceType: parsedUa.deviceType,
    deviceName: parsedUa.label,
    hostname: String(hostname || '').slice(0, 80),
    userAgent: String(userAgent || '').slice(0, 220),
    source: 'cloud',
    status: 'active',
    createdAt: nowIso,
    loginAt: nowIso,
    lastSeenAt: nowIso,
    expiresAt,
  };
  await putItem('admin_sessions', token, sessRecord);

  // Salva no histórico persistente sem o token bruto
  const historyRecord = { ...sessRecord };
  delete historyRecord.token;
  await putItem('admin_login_history', sessionId, historyRecord);
  const allHist = listItems('admin_login_history').sort((a, b) =>
    String(b.loginAt || b.createdAt || '').localeCompare(String(a.loginAt || a.createdAt || ''))
  );
  if (allHist.length > 120) {
    for (const old of allHist.slice(120)) void deleteItem('admin_login_history', old.sessionId || old.id);
  }

  broadcastOtaEvent('admin_tracker_changed', { action: 'admin_login', sessionId, username: matched.username });

  return {
    ok: true,
    token,
    sessionId,
    expiresAt,
    isDefaultPassword: Boolean(matched.isDefaultPassword),
    admin: sanitizeAdmin(matched),
  };
}

export function validateAdminSession(tokenRaw) {
  const token = String(tokenRaw || '').trim();
  if (!token) return null;
  const sess = getItem('admin_sessions', token);
  if (!sess) return null;
  if (Date.parse(sess.expiresAt) < Date.now()) {
    void deleteItem('admin_sessions', token);
    return null;
  }
  const acc = getItem('admin_accounts', sess.adminId);
  if (!acc || acc.active === false) return null;

  // Atualiza lastSeenAt no máximo a cada 30s para manter precisão online
  const lastMs = Date.parse(sess.lastSeenAt || sess.createdAt || 0) || 0;
  if (Date.now() - lastMs > 30_000) {
    const nowIso = new Date().toISOString();
    const nextSess = { ...sess, lastSeenAt: nowIso };
    void putItem('admin_sessions', token, nextSess);
    if (sess.sessionId) {
      const hist = getItem('admin_login_history', sess.sessionId);
      if (hist) void putItem('admin_login_history', sess.sessionId, { ...hist, lastSeenAt: nowIso });
    }
  }

  return { session: sess, admin: sanitizeAdmin(acc), rawAdmin: acc };
}

export async function logoutAdminCloud(tokenRaw) {
  const token = String(tokenRaw || '').trim();
  if (token) {
    const sess = getItem('admin_sessions', token);
    await deleteItem('admin_sessions', token);
    if (sess?.sessionId) {
      const hist = getItem('admin_login_history', sess.sessionId);
      if (hist) {
        await putItem('admin_login_history', sess.sessionId, {
          ...hist,
          status: 'logged_out',
          revokedAt: new Date().toISOString(),
        });
      }
    }
  }
  return { ok: true };
}

export async function createAdminAccount({ username, name, password, role = 'admin' }) {
  const cleanUser = String(username || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '');
  const cleanName = String(name || '').trim() || cleanUser;
  const cleanPw = String(password || '').trim();
  if (!cleanUser || cleanUser.length < 3) {
    throw new Error('Informe um usuário válido (mínimo 3 caracteres).');
  }
  if (cleanPw.length < 6) {
    throw new Error('A senha do administrador precisa ter no mínimo 6 caracteres.');
  }
  const exists = listItems('admin_accounts').some(
    (a) => String(a.username || '').toLowerCase() === cleanUser
  );
  if (exists) throw new Error(`Já existe um administrador com o login "${cleanUser}".`);

  const id = `adm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  const salt = crypto.randomBytes(16).toString('hex');
  const now = new Date().toISOString();
  const created = await putItem('admin_accounts', id, {
    id,
    username: cleanUser,
    name: cleanName,
    role: role === 'superadmin' ? 'superadmin' : 'admin',
    active: true,
    isDefaultPassword: false,
    pwSalt: salt,
    pwHash: hashPassword(cleanPw, salt),
    createdAt: now,
    updatedAt: now,
  });
  return sanitizeAdmin(created);
}

export async function deleteAdminAccount(targetId, actorAdminId) {
  if (targetId === actorAdminId) {
    throw new Error('Você não pode excluir sua própria conta de administrador logada.');
  }
  const all = listItems('admin_accounts').filter((a) => a.active !== false);
  if (all.length <= 1) {
    throw new Error('É obrigatório manter pelo menos 1 administrador ativo.');
  }
  await deleteItem('admin_accounts', targetId);
  return { ok: true };
}

export async function changeAdminPasswordCloud(adminId, currentPassword, newPassword) {
  const acc = getItem('admin_accounts', adminId);
  if (!acc) throw new Error('Conta de administrador não encontrada.');
  if (!verifyHash(currentPassword, acc.pwSalt, acc.pwHash)) {
    throw new Error('Senha atual incorreta.');
  }
  const cleanNew = String(newPassword || '').trim();
  if (cleanNew.length < 6) {
    throw new Error('A nova senha deve ter pelo menos 6 caracteres.');
  }
  const salt = crypto.randomBytes(16).toString('hex');
  await putItem('admin_accounts', acc.id, {
    ...acc,
    pwSalt: salt,
    pwHash: hashPassword(cleanNew, salt),
    isDefaultPassword: false,
    updatedAt: new Date().toISOString(),
  });
  return { ok: true };
}

// =========================================================================
// CONFIGURAÇÕES DE VENDA & DOWNLOAD PÚBLICO (SINCRONIZADO COM A LANDING PAGE)
// =========================================================================
export function getDistributionSettings() {
  const saved = getMetaValue('distribution_settings', {}) || {};
  return {
    planTitle: String(saved.planTitle || 'Fluxo CAD — Plano Vitalício'),
    planSubtitle: String(
      saved.planSubtitle ||
        'Pagamento único • Código exclusivo vitalício • Sem mensalidades • Atualizações OTA em tempo real'
    ),
    monthlyEnabled: saved.monthlyEnabled !== undefined ? Boolean(saved.monthlyEnabled) : true,
    monthlyPrice: Number.isFinite(Number(saved.monthlyPrice)) ? Number(saved.monthlyPrice) : 97,
    monthlyTitle: String(saved.monthlyTitle || 'Plano Mensal'),
    annualEnabled: saved.annualEnabled !== undefined ? Boolean(saved.annualEnabled) : true,
    annualPrice: Number.isFinite(Number(saved.annualPrice)) ? Number(saved.annualPrice) : 897,
    annualTitle: String(saved.annualTitle || 'Plano Anual'),
    lifetimeEnabled: saved.lifetimeEnabled !== undefined ? Boolean(saved.lifetimeEnabled) : true,
    lifetimePrice: Number.isFinite(Number(saved.lifetimePrice)) ? Number(saved.lifetimePrice) : 497,
    pixKey: String(saved.pixKey || ''),
    pixBeneficiary: String(saved.pixBeneficiary || 'VEXX Web — Fluxo CAD'),
    supportWhatsapp: String(saved.supportWhatsapp || '5521980202308'),
    installerUrl: String(
      saved.installerUrl ||
        'https://github.com/euefrai/fluxo-cad-landing/releases/download/v2.0.0/FluxoCAD-Setup-2.0.0.exe'
    ),
    installerVersion: String(saved.installerVersion || '2.0.0'),
  };
}

export async function saveDistributionSettings(patch = {}) {
  const cur = getDistributionSettings();
  const next = {
    planTitle: patch.planTitle !== undefined ? String(patch.planTitle).trim() || cur.planTitle : cur.planTitle,
    planSubtitle: patch.planSubtitle !== undefined ? String(patch.planSubtitle).trim() : cur.planSubtitle,
    monthlyEnabled:
      patch.monthlyEnabled !== undefined ? Boolean(patch.monthlyEnabled) : cur.monthlyEnabled,
    monthlyPrice:
      patch.monthlyPrice !== undefined && Number.isFinite(Number(patch.monthlyPrice))
        ? Math.max(0, Number(patch.monthlyPrice))
        : cur.monthlyPrice,
    monthlyTitle:
      patch.monthlyTitle !== undefined
        ? String(patch.monthlyTitle).trim() || cur.monthlyTitle
        : cur.monthlyTitle,
    annualEnabled:
      patch.annualEnabled !== undefined ? Boolean(patch.annualEnabled) : cur.annualEnabled,
    annualPrice:
      patch.annualPrice !== undefined && Number.isFinite(Number(patch.annualPrice))
        ? Math.max(0, Number(patch.annualPrice))
        : cur.annualPrice,
    annualTitle:
      patch.annualTitle !== undefined
        ? String(patch.annualTitle).trim() || cur.annualTitle
        : cur.annualTitle,
    lifetimeEnabled:
      patch.lifetimeEnabled !== undefined ? Boolean(patch.lifetimeEnabled) : cur.lifetimeEnabled,
    lifetimePrice:
      patch.lifetimePrice !== undefined && Number.isFinite(Number(patch.lifetimePrice))
        ? Math.max(0, Number(patch.lifetimePrice))
        : cur.lifetimePrice,
    pixKey: patch.pixKey !== undefined ? String(patch.pixKey).trim() : cur.pixKey,
    pixBeneficiary:
      patch.pixBeneficiary !== undefined ? String(patch.pixBeneficiary).trim() : cur.pixBeneficiary,
    supportWhatsapp:
      patch.supportWhatsapp !== undefined ? String(patch.supportWhatsapp).trim() : cur.supportWhatsapp,
    installerUrl: patch.installerUrl !== undefined ? String(patch.installerUrl).trim() : cur.installerUrl,
    installerVersion:
      patch.installerVersion !== undefined
        ? String(patch.installerVersion).trim() || cur.installerVersion
        : cur.installerVersion,
  };
  await setMetaValue('distribution_settings', next);
  broadcastOtaEvent('settings_updated', { settings: next });
  return next;
}

// =========================================================================
// AUDITORIA ANTI-PIRATARIA
// =========================================================================
export async function logAuditEvent({
  eventType,
  licenseCode = '',
  userId = '',
  userName = '',
  hostname = '',
  machineId = '',
  ip = '',
  detail = '',
}) {
  const id = `aud-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
  await putItem('audit_logs', id, {
    id,
    eventType: String(eventType || 'info'),
    licenseCode: String(licenseCode || ''),
    userId: String(userId || ''),
    userName: String(userName || ''),
    hostname: String(hostname || ''),
    machineId: String(machineId || ''),
    ip: String(ip || ''),
    detail: String(detail || ''),
    createdAt: new Date().toISOString(),
  });
  // Limita a 250 registros mais recentes
  const all = listItems('audit_logs').sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  );
  if (all.length > 250) {
    for (const old of all.slice(250)) {
      void deleteItem('audit_logs', old.id);
    }
  }
}

export function listAuditLogs(limit = 150) {
  return listItems('audit_logs')
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, Math.min(250, Math.max(10, Number(limit) || 150)));
}

export async function clearAuditLogs() {
  await clearCollection('audit_logs');
  return { ok: true };
}

// =========================================================================
// USUÁRIOS, LICENÇAS VITALÍCIAS, ACESSOS MOMENTÂNEOS & BANIMENTOS
// =========================================================================
function randomSegment(len = 4) {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  return out;
}

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

export function generateUniqueLicenseCode() {
  const existing = new Set(listItems('license_users').map((u) => u.licenseCode));
  for (let i = 0; i < 30; i++) {
    const code = `FCAD-${randomSegment(4)}-${randomSegment(4)}-${randomSegment(4)}`;
    if (!existing.has(code)) return code;
  }
  return `FCAD-${randomSegment(4)}-${randomSegment(4)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function normalizeFeatures(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    jarvis: obj.jarvis !== false,
    exocad: obj.exocad !== false,
    pcSearch: obj.pcSearch !== false,
    ota: obj.ota !== false,
  };
}

function computeFutureIso({ untilIso, durationValue, durationUnit } = {}) {
  if (untilIso && Number.isFinite(Date.parse(untilIso))) {
    return new Date(untilIso).toISOString();
  }
  const value = Math.max(1, Number(durationValue) || 1);
  const unit = String(durationUnit || 'days');
  const unitMs =
    unit === 'minutes'
      ? 60 * 1000
      : unit === 'hours'
        ? 60 * 60 * 1000
        : unit === 'months'
          ? 30 * 24 * 60 * 60 * 1000
          : 24 * 60 * 60 * 1000;
  return new Date(Date.now() + value * unitMs).toISOString();
}

function normalizeFlexxEmail(raw) {
  const s = String(raw || '').trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return '';
  if (s.includes('@')) {
    const [localPart, domainRaw] = s.split('@');
    if (!localPart || !domainRaw) return '';
    const domain = domainRaw === 'flexx' ? 'flexx.id' : domainRaw;
    if (!/^[a-z0-9._%+-]{2,64}$/.test(localPart)) return '';
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) return '';
    return `${localPart}@${domain}`;
  }
  if (/^[a-z0-9._-]{3,40}$/.test(s)) return `${s}@flexx.id`;
  return '';
}

function generateFlexxHandleCode() {
  const existing = new Set(listItems('license_users').map((u) => u.licenseCode));
  for (let i = 0; i < 30; i++) {
    const code = `FLEXX-${randomSegment(4)}-${randomSegment(4)}`;
    if (!existing.has(code)) return code;
  }
  return `FLEXX-${randomSegment(4)}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
}

function createFlexxPasswordRecord(passwordRaw) {
  const pw = String(passwordRaw || '');
  if (pw.length < 4) throw new Error('A senha da Conta Flexx precisa ter pelo menos 4 caracteres.');
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pw, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

function verifyFlexxPasswordRecord(passwordRaw, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const actual = crypto.scryptSync(String(passwordRaw || ''), parts[0], 32).toString('hex');
  const a = Buffer.from(actual, 'hex');
  const b = Buffer.from(parts[1], 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function normalizeAdminMessages(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((m) => m && typeof m === 'object' && m.message)
    .map((m) => ({
      id: String(m.id || `msg-${crypto.randomBytes(3).toString('hex')}`),
      title: String(m.title || 'Recado do Administrador'),
      message: String(m.message || ''),
      level: ['info', 'update', 'warning', 'success'].includes(String(m.level)) ? String(m.level) : 'info',
      author: String(m.author || 'Administrador'),
      createdAt: String(m.createdAt || new Date().toISOString()),
      readAt: String(m.readAt || ''),
    }))
    .slice(0, 40);
}

function hydrateUser(u, { includePasswordHash = false } = {}) {
  if (!u) return null;
  let status = u.status || 'active';
  let banReason = u.banReason || '';
  let banUntil = u.banUntil || '';
  let bannedAt = u.bannedAt || '';
  let autoFixed = false;

  if (status === 'banned_temp' && banUntil) {
    const ms = Date.parse(banUntil);
    if (Number.isFinite(ms) && ms <= Date.now()) {
      status = 'active';
      banReason = '';
      banUntil = '';
      bannedAt = '';
      autoFixed = true;
    }
  }

  const accessType =
    u.accessType === 'none' ? 'none' : u.accessType === 'temporary' ? 'temporary' : 'lifetime';
  const accountType = u.accountType === 'flexx' ? 'flexx' : 'code';
  const flexxEmail = String(u.flexxEmail || '').trim().toLowerCase();
  const expiresAt = String(u.expiresAt || '');
  const isExpired =
    accessType === 'temporary' && Boolean(expiresAt) && Number.isFinite(Date.parse(expiresAt))
      ? Date.parse(expiresAt) <= Date.now()
      : false;
  const licenseCode = String(u.licenseCode || '');
  const hasIssuedCode = /^FCAD-/i.test(licenseCode);
  const planType = String(
    u.planType || (accessType === 'none' ? 'sem_plano' : accessType === 'temporary' ? 'momentaneo' : 'vitalicio')
  );
  const paymentStatus = String(u.paymentStatus || (accessType === 'none' ? 'unpaid' : 'paid'));
  const hasActivePlan =
    status === 'active' &&
    accessType !== 'none' &&
    planType.toLowerCase() !== 'sem_plano' &&
    paymentStatus !== 'unpaid' &&
    paymentStatus !== 'pending' &&
    !isExpired;

  const out = {
    ...u,
    accountType,
    flexxEmail,
    hasIssuedCode,
    planType,
    paymentStatus,
    accessType,
    expiresAt,
    isExpired,
    hasActivePlan,
    adminMessages: normalizeAdminMessages(u.adminMessages),
    features: normalizeFeatures(u.features),
    status,
    banReason,
    banUntil,
    bannedAt,
  };

  if (autoFixed) {
    void putItem('license_users', u.id, { ...out, updatedAt: new Date().toISOString() });
  }
  if (!includePasswordHash) {
    delete out.passwordHash;
  }
  return out;
}

export function listLicenseUsers() {
  return listItems('license_users')
    .map((u) => hydrateUser(u))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function findLicenseUserById(id, opts = {}) {
  return hydrateUser(getItem('license_users', id), opts);
}

export function findLicenseUserByCode(codeRaw) {
  const code = normalizeCode(codeRaw);
  const found = listItems('license_users').find((u) => normalizeCode(u.licenseCode) === code);
  return hydrateUser(found || null);
}

export function findLicenseUserByFlexxEmail(emailRaw, opts = {}) {
  const clean = normalizeFlexxEmail(emailRaw);
  if (!clean) return null;
  const found = listItems('license_users').find(
    (u) =>
      String(u.flexxEmail || '').toLowerCase() === clean ||
      (u.accountType === 'flexx' && String(u.email || '').toLowerCase() === clean)
  );
  return hydrateUser(found || null, opts);
}

export async function createLicenseUser(data = {}, actorName = 'Admin') {
  const name = String(data.name || '').trim();
  if (!name) throw new Error('Informe o nome do usuário.');

  const code = normalizeCode(data.licenseCode || '') || generateUniqueLicenseCode();
  if (findLicenseUserByCode(code)) {
    throw new Error(`O código ${code} já está em uso por outra conta.`);
  }

  const parsedAge =
    data.age !== undefined && data.age !== null && String(data.age).trim() !== ''
      ? Math.max(1, Math.min(120, Math.trunc(Number(data.age))))
      : null;

  const accessType = data.accessType === 'temporary' ? 'temporary' : 'lifetime';
  const expiresAt =
    accessType === 'temporary'
      ? computeFutureIso({
          untilIso: data.expiresAt || data.untilIso,
          durationValue: data.durationValue,
          durationUnit: data.durationUnit,
        })
      : '';

  const paymentStatus =
    data.paymentStatus === 'paid' ||
    data.paymentStatus === 'granted_by_admin' ||
    data.paymentStatus === 'pending'
      ? data.paymentStatus
      : accessType === 'temporary'
        ? 'granted_by_admin'
        : 'paid';

  const id = `usr-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();

  const user = {
    id,
    licenseCode: code,
    name,
    email: String(data.email || '').trim(),
    phone: String(data.phone || '').trim(),
    age: Number.isFinite(parsedAge) ? parsedAge : null,
    studioName: String(data.studioName || '').trim(),
    notes: String(data.notes || '').trim(),
    planType: String(data.planType || (accessType === 'temporary' ? 'momentaneo' : 'vitalicio')),
    paymentStatus,
    accessType,
    expiresAt,
    features: normalizeFeatures(data.features || DEFAULT_FEATURES),
    status: 'active',
    banReason: '',
    bannedAt: '',
    banUntil: '',
    boundMachineId: '',
    boundHostname: '',
    activatedAt: '',
    lastSeenAt: '',
    isAdmin: false,
    createdAt: now,
    updatedAt: now,
  };

  await putItem('license_users', id, user);
  await logAuditEvent({
    eventType: accessType === 'temporary' ? 'temp_grant' : 'admin_grant',
    licenseCode: code,
    userId: id,
    userName: name,
    detail:
      accessType === 'temporary'
        ? `[${actorName}] Acesso momentâneo criado até ${new Date(expiresAt).toLocaleString('pt-BR')}`
        : `[${actorName}] Licença vitalícia emitida (${paymentStatus === 'paid' ? 'Pago' : 'Concedido'})`,
  });
  broadcastOtaEvent('license_changed', { action: 'created', userId: id });
  return hydrateUser(user);
}

export async function updateLicenseUser(id, patch = {}, actorName = 'Admin') {
  const rawExisting = getItem('license_users', id);
  const existing = hydrateUser(rawExisting, { includePasswordHash: true });
  if (!existing) throw new Error('Usuário não encontrado.');

  const nextAccessType =
    patch.accessType !== undefined
      ? patch.accessType === 'none'
        ? 'none'
        : patch.accessType === 'temporary'
          ? 'temporary'
          : 'lifetime'
      : existing.accessType;

  let nextExpiresAt = existing.expiresAt;
  if (nextAccessType === 'lifetime' || nextAccessType === 'none') {
    nextExpiresAt = '';
  } else if (patch.renewDays !== undefined && Number(patch.renewDays) > 0) {
    const baseMs = Math.max(
      Date.now(),
      existing.expiresAt && Number.isFinite(Date.parse(existing.expiresAt))
        ? Date.parse(existing.expiresAt)
        : 0
    );
    nextExpiresAt = new Date(
      baseMs + Math.trunc(Number(patch.renewDays)) * 24 * 60 * 60 * 1000
    ).toISOString();
  } else if (patch.expiresAt || patch.untilIso || patch.durationValue) {
    nextExpiresAt = computeFutureIso({
      untilIso: patch.expiresAt || patch.untilIso,
      durationValue: patch.durationValue,
      durationUnit: patch.durationUnit,
    });
  }

  const nextPlanType =
    nextAccessType === 'none'
      ? 'sem_plano'
      : nextAccessType === 'lifetime'
        ? 'vitalicio'
        : patch.planType
          ? String(patch.planType)
          : existing.planType === 'mensal' || existing.planType === 'anual'
            ? existing.planType
            : 'momentaneo';

  const nextPaymentStatus =
    nextAccessType === 'none'
      ? 'unpaid'
      : patch.paymentStatus !== undefined
        ? String(patch.paymentStatus)
        : existing.paymentStatus === 'unpaid'
          ? 'granted_by_admin'
          : existing.paymentStatus;

  let nextLicenseCode = existing.licenseCode;
  if (patch.licenseCode !== undefined && String(patch.licenseCode).trim()) {
    const normNew = normalizeCode(patch.licenseCode);
    if (normNew && normNew !== existing.licenseCode) {
      const clash = findLicenseUserByCode(normNew);
      if (clash && clash.id !== id) throw new Error(`O código ${normNew} já está em uso.`);
      nextLicenseCode = normNew;
    }
  }

  let nextAge = existing.age;
  if (patch.age !== undefined) {
    if (patch.age === null || String(patch.age).trim() === '') nextAge = null;
    else {
      const n = Math.trunc(Number(patch.age));
      nextAge = Number.isFinite(n) && n >= 1 && n <= 120 ? n : existing.age;
    }
  }

  const updated = {
    ...existing,
    licenseCode: nextLicenseCode,
    name: patch.name !== undefined ? String(patch.name).trim() || existing.name : existing.name,
    email: patch.email !== undefined ? String(patch.email).trim() : existing.email,
    flexxEmail:
      patch.flexxEmail !== undefined
        ? normalizeFlexxEmail(patch.flexxEmail) || existing.flexxEmail
        : existing.flexxEmail,
    phone: patch.phone !== undefined ? String(patch.phone).trim() : existing.phone,
    age: nextAge,
    studioName: patch.studioName !== undefined ? String(patch.studioName).trim() : existing.studioName,
    notes: patch.notes !== undefined ? String(patch.notes).trim() : existing.notes,
    paymentStatus: nextPaymentStatus,
    accessType: nextAccessType,
    planType: nextPlanType,
    expiresAt: nextExpiresAt,
    pendingGrant: nextAccessType !== 'none' ? null : existing.pendingGrant || null,
    features: patch.features !== undefined ? normalizeFeatures(patch.features) : existing.features,
    boundMachineId: patch.unbindMachine === true ? '' : existing.boundMachineId,
    boundHostname: patch.unbindMachine === true ? '' : existing.boundHostname,
    activatedAt: patch.unbindMachine === true ? '' : existing.activatedAt,
    updatedAt: new Date().toISOString(),
  };
  delete updated.isExpired;
  delete updated.hasActivePlan;

  await putItem('license_users', id, updated);
  if (patch.unbindMachine === true) {
    await logAuditEvent({
      eventType: 'unbind_pc',
      licenseCode: updated.licenseCode,
      userId: id,
      userName: updated.name,
      detail: `[${actorName}] Computador desvinculado manualmente.`,
    });
  }
  broadcastOtaEvent('license_changed', { action: 'updated', userId: id });
  return hydrateUser(updated);
}

export async function sendAdminMessageToUser(
  id,
  { title = '', message = '', level = 'info', author = 'Administrador' } = {},
  actorName = 'Admin'
) {
  const existing = hydrateUser(getItem('license_users', id), { includePasswordHash: true });
  if (!existing) throw new Error('Conta não encontrada.');
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) throw new Error('Digite o texto do recado.');
  const item = {
    id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    title: String(title || '').trim() || 'Recado do Administrador',
    message: cleanMsg,
    level: ['info', 'update', 'warning', 'success'].includes(String(level)) ? String(level) : 'info',
    author: String(author || actorName || 'Administrador'),
    createdAt: new Date().toISOString(),
    readAt: '',
  };
  const nextMessages = [item, ...(existing.adminMessages || [])].slice(0, 40);
  const updated = { ...existing, adminMessages: nextMessages, updatedAt: new Date().toISOString() };
  delete updated.isExpired;
  delete updated.hasActivePlan;
  await putItem('license_users', id, updated);
  broadcastOtaEvent('license_changed', { action: 'admin_message', userId: id });
  return { ok: true, message: item, user: hydrateUser(updated) };
}

export async function deleteAdminMessageFromUser(id, messageId) {
  const existing = hydrateUser(getItem('license_users', id), { includePasswordHash: true });
  if (!existing) throw new Error('Conta não encontrada.');
  const nextMessages = (existing.adminMessages || []).filter((m) => m.id !== String(messageId));
  const updated = { ...existing, adminMessages: nextMessages, updatedAt: new Date().toISOString() };
  delete updated.isExpired;
  delete updated.hasActivePlan;
  await putItem('license_users', id, updated);
  broadcastOtaEvent('license_changed', { action: 'admin_message_deleted', userId: id });
  return { ok: true, user: hydrateUser(updated) };
}

export async function markUserAdminMessagesReadOnCloud(id) {
  const existing = hydrateUser(getItem('license_users', id), { includePasswordHash: true });
  if (!existing) return { ok: false, adminMessages: [] };
  const now = new Date().toISOString();
  const nextMessages = (existing.adminMessages || []).map((m) => (m.readAt ? m : { ...m, readAt: now }));
  const updated = { ...existing, adminMessages: nextMessages, updatedAt: now };
  delete updated.isExpired;
  delete updated.hasActivePlan;
  await putItem('license_users', id, updated);
  return { ok: true, adminMessages: nextMessages };
}

export async function grantCodeToLicenseUser(
  id,
  {
    licenseCode = '',
    planPreset = 'lifetime',
    durationValue = 30,
    durationUnit = 'days',
    expiresAt = '',
    activateImmediately = true,
    sendNotice = true,
    noteText = '',
  } = {},
  actorName = 'Admin'
) {
  const existing = hydrateUser(getItem('license_users', id), { includePasswordHash: true });
  if (!existing) throw new Error('Conta não encontrada.');
  const code = normalizeCode(licenseCode) || generateUniqueLicenseCode();
  const clash = findLicenseUserByCode(code);
  if (clash && clash.id !== id) throw new Error(`O código ${code} já pertence a outra conta.`);

  const preset = ['lifetime', 'monthly', 'annual', 'temporary'].includes(String(planPreset))
    ? String(planPreset)
    : 'lifetime';
  const targetAccessType = preset === 'lifetime' ? 'lifetime' : 'temporary';
  const targetPlanType =
    preset === 'lifetime' ? 'vitalicio' : preset === 'annual' ? 'anual' : preset === 'monthly' ? 'mensal' : 'momentaneo';
  const targetExpiresAt =
    targetAccessType === 'temporary'
      ? computeFutureIso({
          untilIso: expiresAt || undefined,
          durationValue: preset === 'annual' ? 365 : preset === 'monthly' ? 30 : Math.max(1, Number(durationValue) || 7),
          durationUnit: preset === 'annual' || preset === 'monthly' ? 'days' : durationUnit || 'days',
        })
      : '';
  const planFriendly =
    targetPlanType === 'vitalicio'
      ? 'Plano Vitalício'
      : targetPlanType === 'anual'
        ? 'Plano Anual (365 dias)'
        : targetPlanType === 'mensal'
          ? 'Plano Mensal (30 dias)'
          : 'Acesso Temporário';
  const now = new Date().toISOString();
  const nextMessages = [...(existing.adminMessages || [])];
  if (sendNotice) {
    const customPart = String(noteText || '').trim();
    nextMessages.unshift({
      id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      title: activateImmediately ? `Plano liberado: ${planFriendly}` : `Código FCAD cedido (${planFriendly})`,
      message: activateImmediately
        ? `O administrador liberou o ${planFriendly} direto na sua conta!\nSeu código exclusivo: ${code}${customPart ? `\n\n${customPart}` : ''}`
        : `O administrador cedeu um código exclusivo para você ativar o ${planFriendly}:\n${code}\n\nClique em "Ativar Código" no topo ou na aba Planos para desbloquear tudo.${customPart ? `\n\n${customPart}` : ''}`,
      level: 'success',
      author: actorName || 'Administrador',
      createdAt: now,
      readAt: '',
    });
  }
  const updated = {
    ...existing,
    licenseCode: code,
    planType: activateImmediately ? targetPlanType : existing.planType,
    paymentStatus: activateImmediately ? 'granted_by_admin' : existing.paymentStatus,
    accessType: activateImmediately ? targetAccessType : existing.accessType,
    expiresAt: activateImmediately ? targetExpiresAt : existing.expiresAt,
    pendingGrant: activateImmediately
      ? null
      : {
          planType: targetPlanType,
          accessType: targetAccessType,
          expiresAt: targetExpiresAt,
          paymentStatus: 'granted_by_admin',
          features: existing.features || DEFAULT_FEATURES,
        },
    adminMessages: nextMessages.slice(0, 40),
    updatedAt: now,
  };
  delete updated.isExpired;
  delete updated.hasActivePlan;
  await putItem('license_users', id, updated);
  await logAuditEvent({
    eventType: 'code_granted',
    licenseCode: code,
    userId: id,
    userName: updated.name,
    detail: `[${actorName}] Código ${code} cedido para ${updated.flexxEmail || updated.name} (${planFriendly}).`,
  });
  broadcastOtaEvent('license_changed', { action: 'code_granted', userId: id });
  return { ok: true, code, user: hydrateUser(updated) };
}

export async function connectFlexxAccountOnCloud({
  mode = 'auto',
  email,
  password,
  name = '',
  phone = '',
  studioName = '',
  machineFingerprint,
  hostname = 'PC',
  ip = '',
}) {
  const flexxEmail = normalizeFlexxEmail(email);
  if (!flexxEmail) throw new Error('Informe um e-mail Flexx válido (ex: seunome@flexx.id).');
  const cleanPassword = String(password || '');
  if (cleanPassword.length < 4) throw new Error('A senha da Conta Flexx precisa ter pelo menos 4 caracteres.');
  if (!machineFingerprint) throw new Error('Identificador de máquina ausente.');

  const existing = findLicenseUserByFlexxEmail(flexxEmail, { includePasswordHash: true });
  const now = new Date().toISOString();

  if (existing) {
    if (mode === 'register') throw new Error(`Já existe uma Conta Flexx com "${flexxEmail}".`);
    if (existing.passwordHash) {
      if (!verifyFlexxPasswordRecord(cleanPassword, existing.passwordHash)) {
        throw new Error('Senha incorreta para esta Conta Flexx.');
      }
    } else {
      existing.passwordHash = createFlexxPasswordRecord(cleanPassword);
    }
    if (existing.status === 'banned_perm' || existing.status === 'banned_temp') {
      throw new Error(`Esta Conta Flexx está suspensa/banida.${existing.banReason ? ` Motivo: ${existing.banReason}` : ''}`);
    }
    const updated = {
      ...existing,
      boundMachineId: machineFingerprint,
      boundHostname: String(hostname || 'PC'),
      activatedAt: existing.activatedAt || now,
      lastSeenAt: now,
      updatedAt: now,
    };
    delete updated.isExpired;
    delete updated.hasActivePlan;
    await putItem('license_users', existing.id, updated);
    const hydrated = hydrateUser(updated);
    const centralSig = signCentralCert({
      mode: 'user',
      userId: hydrated.id,
      licenseCode: hydrated.licenseCode,
      machineFingerprint,
      accessType: hydrated.accessType,
      expiresAt: hydrated.expiresAt,
      status: hydrated.status,
    });
    return { ...hydrated, createdNow: false, centralSig, centralPubKey: getCentralPublicKeyPem() };
  }

  if (mode === 'login') throw new Error(`Conta Flexx "${flexxEmail}" não encontrada.`);

  const id = `flx-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const derivedName =
    String(name || '').trim() ||
    flexxEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  const user = {
    id,
    accountType: 'flexx',
    flexxEmail,
    licenseCode: generateFlexxHandleCode(),
    name: derivedName,
    email: flexxEmail,
    phone: String(phone || '').trim(),
    age: null,
    studioName: String(studioName || '').trim(),
    notes: '',
    planType: 'sem_plano',
    paymentStatus: 'unpaid',
    accessType: 'none',
    expiresAt: '',
    features: { ...DEFAULT_FEATURES },
    passwordHash: createFlexxPasswordRecord(cleanPassword),
    adminMessages: [],
    pendingGrant: null,
    status: 'active',
    banReason: '',
    bannedAt: '',
    banUntil: '',
    boundMachineId: machineFingerprint,
    boundHostname: String(hostname || 'PC'),
    activatedAt: now,
    lastSeenAt: now,
    isAdmin: false,
    createdAt: now,
    updatedAt: now,
  };
  await putItem('license_users', id, user);
  await logAuditEvent({
    eventType: 'flexx_created',
    licenseCode: user.licenseCode,
    userId: id,
    userName: derivedName,
    hostname: String(hostname || ''),
    machineId: String(machineFingerprint),
    ip: String(ip || ''),
    detail: `Nova Conta Flexx criada (${flexxEmail}) — sem plano ativo.`,
  });
  broadcastOtaEvent('license_changed', { action: 'flexx_created', userId: id });
  const hydrated = hydrateUser(user);
  const centralSig = signCentralCert({
    mode: 'user',
    userId: hydrated.id,
    licenseCode: hydrated.licenseCode,
    machineFingerprint,
    accessType: hydrated.accessType,
    expiresAt: hydrated.expiresAt,
    status: hydrated.status,
  });
  return { ...hydrated, createdNow: true, centralSig, centralPubKey: getCentralPublicKeyPem() };
}

export async function redeemLicenseCodeForFlexxOnCloud({
  userId = '',
  flexxEmail = '',
  licenseCode = '',
  machineFingerprint = '',
  hostname = 'PC',
}) {
  const code = normalizeCode(licenseCode);
  if (!code) throw new Error('Informe o código FCAD.');
  const flexxUser =
    (userId ? findLicenseUserById(userId, { includePasswordHash: true }) : null) ||
    findLicenseUserByFlexxEmail(flexxEmail, { includePasswordHash: true });
  if (!flexxUser) throw new Error('Conta Flexx não encontrada.');
  const now = new Date().toISOString();

  if (normalizeCode(flexxUser.licenseCode) === code && flexxUser.pendingGrant) {
    const pg = flexxUser.pendingGrant;
    const updated = {
      ...flexxUser,
      planType: String(pg.planType || 'vitalicio'),
      paymentStatus: String(pg.paymentStatus || 'granted_by_admin'),
      accessType: String(pg.accessType || 'lifetime'),
      expiresAt: String(pg.expiresAt || ''),
      features: normalizeFeatures(pg.features || DEFAULT_FEATURES),
      pendingGrant: null,
      boundMachineId: machineFingerprint || flexxUser.boundMachineId,
      boundHostname: String(hostname || flexxUser.boundHostname || 'PC'),
      lastSeenAt: now,
      updatedAt: now,
    };
    delete updated.isExpired;
    delete updated.hasActivePlan;
    await putItem('license_users', flexxUser.id, updated);
    const hydrated = hydrateUser(updated);
    const centralSig = signCentralCert({
      mode: 'user',
      userId: hydrated.id,
      licenseCode: hydrated.licenseCode,
      machineFingerprint: hydrated.boundMachineId || machineFingerprint,
      accessType: hydrated.accessType,
      expiresAt: hydrated.expiresAt,
      status: hydrated.status,
    });
    broadcastOtaEvent('license_changed', { action: 'flexx_redeemed', userId: hydrated.id });
    return { ...hydrated, centralSig, centralPubKey: getCentralPublicKeyPem() };
  }

  const codeOwner = findLicenseUserByCode(code);
  if (!codeOwner) throw new Error('Código de ativação inválido ou não encontrado.');
  if (codeOwner.status !== 'active' || !codeOwner.hasActivePlan) {
    throw new Error('Este código não possui plano ativo disponível.');
  }
  if (codeOwner.boundMachineId && machineFingerprint && codeOwner.boundMachineId !== machineFingerprint) {
    throw new Error('Este código já está vinculado a outro computador.');
  }
  if (codeOwner.id !== flexxUser.id) {
    await deleteItem('license_users', codeOwner.id);
  }
  const updated = {
    ...flexxUser,
    licenseCode: codeOwner.licenseCode,
    planType: codeOwner.planType,
    paymentStatus: codeOwner.paymentStatus,
    accessType: codeOwner.accessType,
    expiresAt: codeOwner.expiresAt,
    features: codeOwner.features || DEFAULT_FEATURES,
    pendingGrant: null,
    boundMachineId: machineFingerprint || flexxUser.boundMachineId,
    boundHostname: String(hostname || flexxUser.boundHostname || 'PC'),
    lastSeenAt: now,
    updatedAt: now,
  };
  delete updated.isExpired;
  delete updated.hasActivePlan;
  await putItem('license_users', flexxUser.id, updated);
  const hydrated = hydrateUser(updated);
  const centralSig = signCentralCert({
    mode: 'user',
    userId: hydrated.id,
    licenseCode: hydrated.licenseCode,
    machineFingerprint: hydrated.boundMachineId || machineFingerprint,
    accessType: hydrated.accessType,
    expiresAt: hydrated.expiresAt,
    status: hydrated.status,
  });
  broadcastOtaEvent('license_changed', { action: 'flexx_redeemed', userId: hydrated.id });
  return { ...hydrated, centralSig, centralPubKey: getCentralPublicKeyPem() };
}

export async function banLicenseUser(id, opts = {}, actorName = 'Admin') {
  const existing = findLicenseUserById(id);
  if (!existing) throw new Error('Usuário não encontrado.');

  const mode = opts.permanent ? 'banned_perm' : 'banned_temp';
  const reason = String(opts.reason || '').trim() || 'Suspensão aplicada pela administração.';
  const now = new Date().toISOString();
  const banUntil =
    mode === 'banned_temp'
      ? computeFutureIso({
          untilIso: opts.untilIso,
          durationValue: opts.durationValue,
          durationUnit: opts.durationUnit,
        })
      : '';

  const updated = {
    ...existing,
    status: mode,
    banReason: reason,
    bannedAt: now,
    banUntil,
    updatedAt: now,
  };
  delete updated.isExpired;

  await putItem('license_users', id, updated);
  await logAuditEvent({
    eventType: mode === 'banned_perm' ? 'ban_perm' : 'ban_temp',
    licenseCode: updated.licenseCode,
    userId: id,
    userName: updated.name,
    detail: `[${actorName}] ${mode === 'banned_perm' ? 'Banimento permanente' : `Suspenso até ${new Date(banUntil).toLocaleString('pt-BR')}`}. Motivo: ${reason}`,
  });
  broadcastOtaEvent('license_changed', { action: 'banned', userId: id, status: mode, banUntil });
  return hydrateUser(updated);
}

export async function unbanLicenseUser(id, actorName = 'Admin') {
  const existing = findLicenseUserById(id);
  if (!existing) throw new Error('Usuário não encontrado.');

  const updated = {
    ...existing,
    status: 'active',
    banReason: '',
    bannedAt: '',
    banUntil: '',
    updatedAt: new Date().toISOString(),
  };
  delete updated.isExpired;

  await putItem('license_users', id, updated);
  await logAuditEvent({
    eventType: 'unban',
    licenseCode: updated.licenseCode,
    userId: id,
    userName: updated.name,
    detail: `[${actorName}] Conta reativada.`,
  });
  broadcastOtaEvent('license_changed', { action: 'unbanned', userId: id });
  return hydrateUser(updated);
}

export async function deleteLicenseUser(id, actorName = 'Admin') {
  const existing = findLicenseUserById(id);
  if (!existing) throw new Error('Usuário não encontrado.');
  await deleteItem('license_users', id);
  await logAuditEvent({
    eventType: 'delete_user',
    licenseCode: existing.licenseCode,
    userId: id,
    userName: existing.name,
    detail: `[${actorName}] Conta e código único excluídos permanentemente.`,
  });
  broadcastOtaEvent('license_changed', { action: 'deleted', userId: id });
  return { ok: true, deleted: existing };
}

// =========================================================================
// ATIVAÇÃO POR MÁQUINA & HEARTBEAT EM TEMPO REAL (CHAMADO PELOS PCS CLIENTES)
// =========================================================================
export async function activateLicenseOnCloud({
  licenseCode,
  name,
  email,
  phone,
  age,
  studioName,
  machineFingerprint,
  hostname,
  ip = '',
  userAgent = '',
}) {
  const code = normalizeCode(licenseCode);
  if (!code) throw new Error('Informe o código único de ativação (ex.: FCAD-XXXX-XXXX-XXXX).');
  if (!machineFingerprint) throw new Error('Identificador de hardware ausente.');

  const user = findLicenseUserByCode(code);
  if (!user) {
    await logAuditEvent({
      eventType: 'wrong_code',
      licenseCode: code,
      hostname: String(hostname || ''),
      machineId: String(machineFingerprint),
      ip: String(ip || ''),
      detail: 'Tentativa de ativação com código inexistente ou revogado.',
    });
    throw new Error('Código de licença inválido ou excluído.');
  }

  if (user.paymentStatus === 'pending') {
    throw new Error('Pagamento ainda aguardando confirmação pelo administrador.');
  }
  if (user.status === 'banned_perm') {
    await logAuditEvent({
      eventType: 'banned_attempt',
      licenseCode: code,
      userId: user.id,
      userName: user.name,
      hostname: String(hostname || ''),
      machineId: String(machineFingerprint),
      ip: String(ip || ''),
      detail: 'Conta banida permanentemente tentou ativar.',
    });
    throw new Error(`Conta banida permanentemente.${user.banReason ? ` Motivo: ${user.banReason}` : ''}`);
  }
  if (user.status === 'banned_temp') {
    await logAuditEvent({
      eventType: 'banned_attempt',
      licenseCode: code,
      userId: user.id,
      userName: user.name,
      hostname: String(hostname || ''),
      machineId: String(machineFingerprint),
      ip: String(ip || ''),
      detail: `Conta suspensa temporariamente tentou ativar (até ${user.banUntil}).`,
    });
    throw new Error(
      `Conta suspensa até ${new Date(user.banUntil).toLocaleString('pt-BR')}.${user.banReason ? ` Motivo: ${user.banReason}` : ''}`
    );
  }
  if (user.isExpired) {
    await logAuditEvent({
      eventType: 'expired_attempt',
      licenseCode: code,
      userId: user.id,
      userName: user.name,
      hostname: String(hostname || ''),
      machineId: String(machineFingerprint),
      ip: String(ip || ''),
      detail: 'Acesso momentâneo expirado tentou ativar.',
    });
    throw new Error('Este acesso momentâneo já expirou. Adquira o Plano Vitalício ou fale com o administrador.');
  }

  if (user.boundMachineId && user.boundMachineId !== machineFingerprint) {
    await logAuditEvent({
      eventType: 'machine_mismatch',
      licenseCode: code,
      userId: user.id,
      userName: user.name,
      hostname: String(hostname || ''),
      machineId: String(machineFingerprint),
      ip: String(ip || ''),
      detail: `ALERTA ANTI-PIRATARIA: código já vinculado ao PC "${user.boundHostname || user.boundMachineId.slice(0, 8)}" tentou ativar em outro PC!`,
    });
    throw new Error(
      `Este código já está vinculado definitivamente a outro computador (${user.boundHostname || 'outro PC'}).`
    );
  }

  let nextAge = user.age;
  if (age !== undefined && age !== null && String(age).trim() !== '') {
    const n = Math.trunc(Number(age));
    if (Number.isFinite(n) && n >= 1 && n <= 120) nextAge = n;
  }
  const now = new Date().toISOString();
  const cleanIp = normalizeCloudIp(ip);
  const parsedUa = parseCloudUserAgent(userAgent, hostname);
  const location = await resolveCloudIpGeo(cleanIp, 1200);
  const prevHistory = Array.isArray(user.deviceHistory) ? user.deviceHistory : [];
  const nextHistory = [
    {
      id: `udev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      hostname: String(hostname || 'PC'),
      machineId: String(machineFingerprint).slice(0, 18),
      ip: cleanIp,
      location,
      os: parsedUa.os,
      browser: parsedUa.browser,
      deviceType: parsedUa.deviceType,
      event: 'activation',
      seenAt: now,
    },
    ...prevHistory.filter(
      (h) => !(h.hostname === String(hostname || 'PC') && h.ip === cleanIp && h.event === 'activation')
    ),
  ].slice(0, 20);

  const updated = {
    ...user,
    name: String(name || '').trim() || user.name,
    email: String(email || '').trim() || user.email,
    phone: String(phone || '').trim() || user.phone,
    age: nextAge,
    studioName: String(studioName || '').trim() || user.studioName,
    boundMachineId: machineFingerprint,
    boundHostname: String(hostname || 'PC'),
    lastIp: cleanIp,
    lastLocation: location,
    lastOs: parsedUa.os,
    lastBrowser: parsedUa.browser,
    deviceHistory: nextHistory,
    activatedAt: user.activatedAt || now,
    lastSeenAt: now,
    updatedAt: now,
  };
  delete updated.isExpired;

  await putItem('license_users', user.id, updated);
  const hydrated = hydrateUser(updated);
  const centralSig = signCentralCert({
    mode: 'user',
    userId: hydrated.id,
    licenseCode: hydrated.licenseCode,
    machineFingerprint,
    accessType: hydrated.accessType,
    expiresAt: hydrated.expiresAt,
    status: hydrated.status,
  });
  broadcastOtaEvent('license_changed', { action: 'activated', userId: hydrated.id });
  return { ...hydrated, centralSig, centralPubKey: getCentralPublicKeyPem() };
}

export async function verifyHeartbeatOnCloud({
  userId = '',
  licenseCode,
  machineFingerprint,
  hostname,
  ip = '',
  userAgent = '',
}) {
  const user = (userId ? findLicenseUserById(userId, { includePasswordHash: true }) : null) || findLicenseUserByCode(licenseCode);
  if (!user) {
    return { ok: false, exists: false, deleted: true, error: 'Conta excluída pelo administrador.' };
  }
  if (user.accountType !== 'flexx' && user.boundMachineId && machineFingerprint && user.boundMachineId !== machineFingerprint) {
    return {
      ok: false,
      exists: true,
      unbound: true,
      error: 'Licença desvinculada deste computador pelo administrador.',
    };
  }
  const now = new Date().toISOString();
  const cleanIp = normalizeCloudIp(ip);
  const parsedUa = parseCloudUserAgent(userAgent, hostname || user.boundHostname);
  const location =
    cleanIp && cleanIp !== '0.0.0.0'
      ? cleanIp === user.lastIp && user.lastLocation?.label
        ? user.lastLocation
        : await resolveCloudIpGeo(cleanIp, 1000)
      : user.lastLocation || defaultCloudLocation(cleanIp);

  const prevHistory = Array.isArray(user.deviceHistory) ? user.deviceHistory : [];
  let nextHistory = prevHistory;
  const lastEntry = prevHistory[0];
  if (
    cleanIp &&
    cleanIp !== '0.0.0.0' &&
    (!lastEntry || lastEntry.ip !== cleanIp || lastEntry.hostname !== String(hostname || user.boundHostname || 'PC'))
  ) {
    nextHistory = [
      {
        id: `udev-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
        hostname: String(hostname || user.boundHostname || 'PC'),
        machineId: String(machineFingerprint || user.boundMachineId || '').slice(0, 18),
        ip: cleanIp,
        location,
        os: parsedUa.os,
        browser: parsedUa.browser,
        deviceType: parsedUa.deviceType,
        event: 'heartbeat',
        seenAt: now,
      },
      ...prevHistory,
    ].slice(0, 20);
  } else if (lastEntry) {
    nextHistory = [{ ...lastEntry, seenAt: now, location }, ...prevHistory.slice(1)];
  }

  const updated = {
    ...user,
    boundHostname: String(hostname || '') || user.boundHostname,
    lastIp: cleanIp && cleanIp !== '0.0.0.0' ? cleanIp : user.lastIp || '',
    lastLocation: location,
    lastOs: parsedUa.os || user.lastOs || '',
    lastBrowser: parsedUa.browser || user.lastBrowser || '',
    deviceHistory: nextHistory,
    lastSeenAt: now,
  };
  delete updated.isExpired;
  await putItem('license_users', user.id, updated);

  const hydrated = hydrateUser(updated);
  const centralSig = signCentralCert({
    mode: 'user',
    userId: hydrated.id,
    licenseCode: hydrated.licenseCode,
    machineFingerprint: hydrated.boundMachineId || machineFingerprint || '',
    accessType: hydrated.accessType,
    expiresAt: hydrated.expiresAt,
    status: hydrated.status,
  });

  return {
    ok: true,
    exists: true,
    user: { ...hydrated, centralSig, centralPubKey: getCentralPublicKeyPem() },
  };
}

// =========================================================================
// PEDIDOS PIX & WEBHOOKS DE PAGAMENTO AUTOMÁTICO (PREPARADOS)
// =========================================================================
export function listLicenseOrders() {
  return listItems('license_orders').sort((a, b) =>
    String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
  );
}

export function findLicenseOrderById(id) {
  return getItem('license_orders', id);
}

export async function createPaymentOrder(data = {}) {
  const name = String(data.name || '').trim();
  const phone = String(data.phone || '').trim();
  const email = String(data.email || '').trim();
  if (!name) throw new Error('Informe seu nome completo.');
  if (!phone && !email) throw new Error('Informe seu WhatsApp ou E-mail para receber o código.');

  const dist = getDistributionSettings();
  const planOption =
    data.planOption === 'monthly' || data.planOption === 'annual' ? data.planOption : 'lifetime';
  const orderAmount =
    planOption === 'monthly'
      ? dist.monthlyPrice
      : planOption === 'annual'
        ? dist.annualPrice
        : dist.lifetimePrice;

  const parsedAge =
    data.age !== undefined && data.age !== null && String(data.age).trim() !== ''
      ? Math.max(1, Math.min(120, Math.trunc(Number(data.age))))
      : null;

  const id = `ord-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const now = new Date().toISOString();
  let pixQrCode = '';
  let pixQrBase64 = '';
  let externalPaymentId = '';
  let pixGateway = 'manual';

  // Integração automática Mercado Pago PIX dinâmico na nuvem (quando MERCADOPAGO_ACCESS_TOKEN está no Render)
  const mpToken = String(process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  if (mpToken && orderAmount > 0 && !String(data.paymentMethod || '').startsWith('WEBHOOK:')) {
    try {
      const publicOrigin = String(process.env.PUBLIC_ORIGIN || 'https://fluxo-page.onrender.com').replace(/\/$/, '');
      const webhookSecret = String(process.env.WEBHOOK_SECRET || '').trim();
      const notificationUrl = webhookSecret
        ? `${publicOrigin}/api/webhook/mercadopago?secret=${encodeURIComponent(webhookSecret)}`
        : `${publicOrigin}/api/webhook/mercadopago`;
      const mpResp = await fetch('https://api.mercadopago.com/v1/payments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${mpToken}`,
          'Content-Type': 'application/json',
          'X-Idempotency-Key': id,
        },
        body: JSON.stringify({
          transaction_amount: Number(orderAmount.toFixed(2)),
          description: `Fluxo CAD — ${planOption === 'monthly' ? 'Mensal' : planOption === 'annual' ? 'Anual' : 'Vitalício'}`,
          payment_method_id: 'pix',
          external_reference: id,
          notification_url: notificationUrl,
          payer: {
            email: email || 'comprador@fluxocad.com.br',
            first_name: name.split(' ')[0].slice(0, 40),
          },
        }),
        signal: AbortSignal.timeout(12000),
      });
      const mpData = await mpResp.json().catch(() => ({}));
      if (mpResp.ok && mpData?.id) {
        externalPaymentId = String(mpData.id);
        pixQrCode = String(mpData?.point_of_interaction?.transaction_data?.qr_code || '');
        const b64 = String(mpData?.point_of_interaction?.transaction_data?.qr_code_base64 || '');
        pixQrBase64 = b64 ? `data:image/png;base64,${b64}` : '';
        pixGateway = 'mercadopago';
      }
    } catch {
      // fallback gracioso para PIX estático configurado
    }
  }

  const order = {
    id,
    name,
    email,
    phone,
    age: Number.isFinite(parsedAge) ? parsedAge : null,
    studioName: String(data.studioName || '').trim(),
    planOption,
    amount: orderAmount,
    paymentMethod: String(data.paymentMethod || 'PIX'),
    pixGateway,
    externalPaymentId,
    pixQrCode,
    pixQrBase64,
    receiptNote: String(data.receiptNote || '').trim(),
    status: 'pending',
    issuedUserId: '',
    issuedLicenseCode: '',
    createdAt: now,
    updatedAt: now,
  };

  await putItem('license_orders', id, order);
  broadcastOtaEvent('license_changed', { action: 'order_created', orderId: id });
  return order;
}

export async function approvePaymentOrder(orderId, actorName = 'Admin') {
  const order = findLicenseOrderById(orderId);
  if (!order) throw new Error('Solicitação de pagamento não encontrada.');
  if (order.status === 'approved' && order.issuedLicenseCode) {
    return { order, user: findLicenseUserById(order.issuedUserId) };
  }

  const planOption = order.planOption || 'lifetime';
  const planConfig =
    planOption === 'monthly'
      ? {
          accessType: 'temporary',
          durationValue: 30,
          durationUnit: 'days',
          planType: 'mensal',
          label: 'Plano Mensal (30 dias)',
        }
      : planOption === 'annual'
        ? {
            accessType: 'temporary',
            durationValue: 365,
            durationUnit: 'days',
            planType: 'anual',
            label: 'Plano Anual (365 dias)',
          }
        : {
            accessType: 'lifetime',
            planType: 'vitalicio',
            label: 'Plano Vitalício',
          };

  const user = await createLicenseUser(
    {
      name: order.name,
      email: order.email,
      phone: order.phone,
      age: order.age,
      studioName: order.studioName,
      notes: order.receiptNote ? `PIX ${planConfig.label} (${order.receiptNote})` : `Pagamento ${planConfig.label} aprovado`,
      accessType: planConfig.accessType,
      durationValue: planConfig.durationValue,
      durationUnit: planConfig.durationUnit,
      planType: planConfig.planType,
      paymentStatus: 'paid',
    },
    actorName
  );

  const updated = {
    ...order,
    status: 'approved',
    issuedUserId: user.id,
    issuedLicenseCode: user.licenseCode,
    updatedAt: new Date().toISOString(),
  };
  await putItem('license_orders', orderId, updated);
  broadcastOtaEvent('license_changed', {
    action: 'order_approved',
    orderId,
    licenseCode: user.licenseCode,
  });
  return { order: updated, user };
}

export async function rejectPaymentOrder(orderId) {
  const order = findLicenseOrderById(orderId);
  if (!order) throw new Error('Pedido não encontrado.');
  const updated = { ...order, status: 'rejected', updatedAt: new Date().toISOString() };
  await putItem('license_orders', orderId, updated);
  return updated;
}

export async function deletePaymentOrder(orderId) {
  await deleteItem('license_orders', orderId);
  return { ok: true };
}

/**
 * Webhook Universal pronto para Mercado Pago, Asaas, Kiwify ou Checkout Custom.
 * Ativado automaticamente assim que WEBHOOK_SECRET for definido nas variáveis do Render.
 */
export async function processPaymentWebhook({ gateway, payload, providedSecret }) {
  const expectedSecret = String(process.env.WEBHOOK_SECRET || '').trim();
  const mpToken = String(process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim();
  if (!expectedSecret) {
    return {
      ok: false,
      statusCode: 503,
      error: 'Webhook ainda não ativado. Defina WEBHOOK_SECRET nas variáveis de ambiente do Render.',
    };
  }
  const secretBufA = Buffer.from(String(providedSecret || ''), 'utf8');
  const secretBufB = Buffer.from(expectedSecret, 'utf8');
  const secretValid =
    secretBufA.length === secretBufB.length && crypto.timingSafeEqual(secretBufA, secretBufB);
  if (!secretValid) {
    return { ok: false, statusCode: 401, error: 'Assinatura/segredo do webhook inválido.' };
  }

  let p = payload && typeof payload === 'object' ? payload : {};

  // Se for notificação do Mercado Pago ({ data: { id } }), consulta status real na API oficial antes de liberar!
  const gwLower = String(gateway || '').toLowerCase();
  const mpPaymentId = String(p?.data?.id || (gwLower === 'mercadopago' ? p?.id : '') || '').trim();
  if (gwLower === 'mercadopago' && mpToken && mpPaymentId && !p.status) {
    try {
      const checkResp = await fetch(
        `https://api.mercadopago.com/v1/payments/${encodeURIComponent(mpPaymentId)}`,
        {
          headers: { Authorization: `Bearer ${mpToken}` },
          signal: AbortSignal.timeout(10000),
        }
      );
      if (checkResp.ok) {
        const verified = await checkResp.json();
        p = { ...p, ...verified };
      }
    } catch {
      // prossegue com dados recebidos
    }
  }

  // Extrai dados do comprador nos formatos padrão de Mercado Pago / Asaas / Kiwify / Genérico
  const customer = p.customer || p.Customer || p.payer || p.buyer || {};
  const isPaid =
    p.status === 'approved' ||
    p.status === 'paid' ||
    p.order_status === 'paid' ||
    p.event === 'PAYMENT_RECEIVED' ||
    p.event === 'PAYMENT_CONFIRMED' ||
    p.payment?.status === 'RECEIVED' ||
    p.payment?.status === 'CONFIRMED' ||
    p.paid === true;

  if (!isPaid) {
    return { ok: true, ignored: true, message: 'Evento recebido e ignorado (status ainda não pago).' };
  }

  const externalRef = String(p.external_reference || p.payment?.externalReference || p.order_id || '').trim();
  const refId = String(p.referenceId || p.id || p.payment?.id || p.data?.id || externalRef || '').trim();

  // 1. Tenta localizar pedido pendente criado no checkout da landing page pelo ID/externalPaymentId
  const existingOrders = listLicenseOrders();
  const matchedPending = existingOrders.find(
    (o) =>
      (externalRef && o.id === externalRef) ||
      (refId && o.externalPaymentId && String(o.externalPaymentId) === refId)
  );
  if (matchedPending) {
    const approved = await approvePaymentOrder(matchedPending.id, `Webhook:${gateway}`);
    return {
      ok: true,
      matchedExistingOrder: true,
      order: approved.order,
      user: approved.user,
      licenseCode: approved.user.licenseCode,
    };
  }

  // 2. Evita duplicar licença caso o gateway reenvie o mesmo webhook
  if (refId) {
    const dup = existingOrders.find((o) => String(o.receiptNote || '').includes(`REF:${refId}`));
    if (dup && dup.issuedLicenseCode) {
      return { ok: true, duplicate: true, order: dup, licenseCode: dup.issuedLicenseCode };
    }
  }

  const name = String(
    p.name || customer.full_name || customer.name || customer.first_name || 'Cliente Vitalício'
  ).trim();
  const email = String(p.email || customer.email || '').trim();
  const phone = String(p.phone || customer.mobile || customer.phone || '').trim();

  const order = await createPaymentOrder({
    name,
    email,
    phone,
    studioName: String(p.studioName || ''),
    planOption: p.planOption || 'lifetime',
    paymentMethod: `WEBHOOK:${String(gateway || 'auto').toUpperCase()}`,
    receiptNote: refId ? `Automático ${gateway} (REF:${refId})` : `Automático ${gateway}`,
  });
  const approved = await approvePaymentOrder(order.id, `Webhook:${gateway}`);
  return {
    ok: true,
    order: approved.order,
    user: approved.user,
    licenseCode: approved.user.licenseCode,
  };
}

// =========================================================================
// CENTRAL OTA NA NUVEM (GITHUB RELEASES / R2 / UPLOAD DIRETO + PUSH SSE)
// =========================================================================
export function listOtaReleases() {
  return listItems('ota_releases').sort((a, b) =>
    String(b.publishedAt || '').localeCompare(String(a.publishedAt || ''))
  );
}

export function getLatestOtaManifest() {
  const list = listOtaReleases();
  return list[0] || null;
}

export function getOtaBundleLocalPath(releaseId) {
  const safe = path.basename(String(releaseId || ''));
  if (!safe) return null;
  const full = path.join(CLOUD_OTA_DIR, safe.endsWith('.bundle.gz') ? safe : `${safe}.bundle.gz`);
  return fs.existsSync(full) ? full : null;
}

export async function publishCloudOtaRelease(
  { version, notes = '', downloadUrl = '', sha256 = '', sizeBytes = 0, fileCount = 0, bundleBase64 = '', installerUrl = '' },
  actorName = 'Admin'
) {
  const cleanVer = String(version || '').trim();
  if (!cleanVer) throw new Error('Informe o número da versão (ex.: 2.1.0).');

  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const releaseId = `rel-${cleanVer}-${stamp}-${crypto.randomBytes(2).toString('hex')}`;

  let finalSha = String(sha256 || '').trim();
  let finalSize = Number(sizeBytes) || 0;
  let storedLocally = false;
  let finalDownloadUrl = String(downloadUrl || '').trim();

  if (bundleBase64) {
    const buf = Buffer.from(String(bundleBase64), 'base64');
    if (buf.length < 32) throw new Error('Arquivo .bundle.gz inválido ou vazio.');
    if (!fs.existsSync(CLOUD_OTA_DIR)) fs.mkdirSync(CLOUD_OTA_DIR, { recursive: true });
    fs.writeFileSync(path.join(CLOUD_OTA_DIR, `${releaseId}.bundle.gz`), buf);
    finalSha = crypto.createHash('sha256').update(buf).digest('hex');
    finalSize = buf.length;
    storedLocally = true;
  } else if (!finalDownloadUrl) {
    throw new Error('Envie o pacote .bundle.gz ou informe a URL direta do pacote (ex.: GitHub Releases / R2).');
  }

  const manifest = {
    releaseId,
    version: cleanVer,
    notes: String(notes || '').trim() || `Atualização v${cleanVer} publicada por ${actorName}`,
    publishedAt: now.toISOString(),
    publishedBy: actorName,
    centralHostname: 'Fluxo CAD Cloud (Render)',
    fileCount: Number(fileCount) || 0,
    sizeBytes: finalSize,
    sha256: finalSha,
    downloadUrl: finalDownloadUrl,
    storedLocally,
    bundleFilename: `${releaseId}.bundle.gz`,
  };

  await putItem('ota_releases', releaseId, manifest);

  // Atualiza opcionalmente o link do instalador .exe público na Landing Page
  if (installerUrl) {
    await saveDistributionSettings({ installerUrl, installerVersion: cleanVer });
  }

  // Mantém no máximo 15 releases no histórico
  const all = listOtaReleases();
  if (all.length > 15) {
    for (const old of all.slice(15)) {
      await deleteItem('ota_releases', old.releaseId);
      const localFile = getOtaBundleLocalPath(old.releaseId);
      if (localFile) {
        try {
          fs.unlinkSync(localFile);
        } catch {}
      }
    }
  }

  // DISPARA PUSH INSTANTÂNEO VIA SSE -> BOTÃO FLUTUANTE "ATUALIZAR" APARECE EM TODOS OS PCS CLIENTES!
  broadcastOtaEvent('ota_release', manifest);

  return {
    ok: true,
    manifest,
    notifiedClients: otaClients.size,
  };
}

export function getCloudHealthSummary() {
  const storage = getStorageInfo();
  const latest = getLatestOtaManifest();
  return {
    ok: true,
    service: 'Fluxo CAD Cloud Central + Landing Page',
    storageMode: storage.mode,
    persistentCloudDb: storage.persistentCloudDb,
    webhookEnabled: Boolean(String(process.env.WEBHOOK_SECRET || '').trim()),
    connectedClients: otaClients.size,
    latestRelease: latest ? { releaseId: latest.releaseId, version: latest.version, publishedAt: latest.publishedAt } : null,
    serverTime: new Date().toISOString(),
  };
}

// =========================================================================
// AVISOS GLOBAIS DOS ADMINISTRADORES (EXIBIDOS NOS LEMBRETES DE TODOS OS PCS)
// =========================================================================
export function listCloudAnnouncements(limit = 50) {
  return listItems('global_announcements')
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    })
    .slice(0, Math.min(100, Math.max(1, Number(limit) || 50)));
}

export async function createCloudAnnouncement(
  { title, message, level = 'info', pinned = false } = {},
  actorName = 'Admin Fluxo'
) {
  const cleanTitle = String(title || '').trim().slice(0, 140);
  const cleanMessage = String(message || '').trim().slice(0, 2000);
  if (!cleanTitle) throw new Error('Informe o título do aviso.');
  if (!cleanMessage) throw new Error('Escreva o conteúdo do aviso para os usuários.');
  const cleanLevel = ['info', 'update', 'warning', 'success'].includes(String(level))
    ? String(level)
    : 'info';
  const id = `ann-cloud-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const item = {
    id,
    title: cleanTitle,
    message: cleanMessage,
    level: cleanLevel,
    pinned: Boolean(pinned),
    author: String(actorName || 'Admin Fluxo').slice(0, 80),
    source: 'cloud',
    createdAt: new Date().toISOString(),
  };
  await putItem('global_announcements', id, item);
  const all = listCloudAnnouncements(100);
  if (all.length > 80) {
    for (const old of all.slice(80)) {
      await deleteItem('global_announcements', old.id);
    }
  }
  broadcastOtaEvent('announcement_created', item);
  return item;
}

export async function deleteCloudAnnouncement(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('ID do aviso inválido.');
  await deleteItem('global_announcements', cleanId);
  broadcastOtaEvent('announcement_deleted', { id: cleanId });
  return { ok: true, id: cleanId };
}

// =========================================================================
// CATÁLOGO CLOUD DE EXTENSÕES (FLUXO STORE SINCRONIZADA NA NUVEM)
// =========================================================================
export function listCloudExtensions() {
  return listItems('cloud_extensions').sort((a, b) =>
    String(a.name || a.id || '').localeCompare(String(b.name || b.id || ''))
  );
}

export async function upsertCloudExtension(payload = {}, actorName = 'Admin Fluxo') {
  const id = String(payload.id || '')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '');
  const name = String(payload.name || '').trim().slice(0, 120);
  const version = String(payload.version || '1.0.0').trim().slice(0, 30);
  if (!id || id.length < 3) throw new Error('Informe um ID válido para a extensão (ex.: fluxo.terminal-pro).');
  if (!name) throw new Error('Informe o nome da extensão.');

  const prev = getItem('cloud_extensions', id) || {};
  const now = new Date().toISOString();
  const validCats = [
    'terminal',
    'themes',
    'productivity',
    'clinical',
    'services',
    'ai_models',
    'local-ai',
    'voices',
    'models_3d',
    'models3d',
    'skills',
  ];
  const category = validCats.includes(String(payload.category || ''))
    ? String(payload.category)
    : prev.category || 'skills';

  const item = {
    ...prev,
    id,
    name,
    version,
    category,
    shortDescription: String(payload.shortDescription ?? prev.shortDescription ?? '').trim().slice(0, 280),
    longDescription: String(
      payload.longDescription ?? payload.shortDescription ?? prev.longDescription ?? ''
    )
      .trim()
      .slice(0, 2500),
    author: String(payload.author ?? prev.author ?? 'Fluxo CAD Oficial').trim().slice(0, 80),
    official: payload.official !== undefined ? Boolean(payload.official) : prev.official ?? true,
    verified: payload.verified !== undefined ? Boolean(payload.verified) : prev.verified ?? true,
    sizeLabel: String(payload.sizeLabel ?? prev.sizeLabel ?? 'Pacote Cloud').trim().slice(0, 40),
    minRamGb: Number(payload.minRamGb ?? prev.minRamGb ?? 2) || 2,
    downloadUrl: String(payload.downloadUrl ?? prev.downloadUrl ?? '').trim().slice(0, 500),
    sha256: String(payload.sha256 ?? prev.sha256 ?? '').trim().slice(0, 128),
    tags: Array.isArray(payload.tags)
      ? payload.tags.map(String).slice(0, 15)
      : Array.isArray(prev.tags)
        ? prev.tags
        : [],
    changelog: Array.isArray(payload.changelog)
      ? payload.changelog.map(String).slice(0, 15)
      : typeof payload.changelogNote === 'string' && payload.changelogNote.trim()
        ? [`v${version}: ${payload.changelogNote.trim()}`, ...(Array.isArray(prev.changelog) ? prev.changelog : [])].slice(0, 15)
        : Array.isArray(prev.changelog)
          ? prev.changelog
          : [],
    publishedBy: String(actorName || 'Admin Fluxo').slice(0, 80),
    updatedAt: now,
    createdAt: prev.createdAt || now,
  };

  await putItem('cloud_extensions', id, item);
  broadcastOtaEvent('extensions_catalog_updated', { id, version, updatedAt: now });
  return item;
}

export async function deleteCloudExtension(id) {
  const cleanId = String(id || '').trim();
  if (!cleanId) throw new Error('ID da extensão inválido.');
  await deleteItem('cloud_extensions', cleanId);
  broadcastOtaEvent('extensions_catalog_updated', { id: cleanId, deleted: true });
  return { ok: true, id: cleanId };
}

// =========================================================================
// RASTREADOR CLOUD DE DISPOSITIVOS & SESSÕES (USUÁRIO + ADMIN)
// =========================================================================
export function getMyAccountDevicesOnCloud({ licenseCode, machineFingerprint }) {
  const user = findLicenseUserByCode(licenseCode);
  if (!user) {
    throw new Error('Licença não encontrada na Central.');
  }
  if (user.boundMachineId && machineFingerprint && user.boundMachineId !== machineFingerprint) {
    throw new Error('Dispositivo não corresponde à licença vinculada.');
  }
  const liveClients = listConnectedOtaClients();
  const matchingClient = liveClients.find(
    (c) =>
      (user.boundMachineId && c.machineId && c.machineId === user.boundMachineId) ||
      (user.boundHostname && c.hostname && c.hostname.toLowerCase() === user.boundHostname.toLowerCase())
  );
  return {
    ok: true,
    account: {
      userId: user.id,
      name: user.name,
      studioName: user.studioName,
      licenseCode: user.licenseCode,
      planType: user.planType || 'vitalicio',
      boundHostname: user.boundHostname || '',
      boundMachineId: user.boundMachineId ? user.boundMachineId.slice(0, 12) : '',
      lastIp: matchingClient?.ip || user.lastIp || '',
      lastLocation: matchingClient?.location || user.lastLocation || defaultCloudLocation(user.lastIp || ''),
      activatedAt: user.activatedAt || '',
      lastSeenAt: matchingClient ? new Date().toISOString() : user.lastSeenAt || '',
      onlineNow: Boolean(matchingClient),
      appVersion: matchingClient?.version || '',
    },
    devices: Array.isArray(user.deviceHistory) ? user.deviceHistory : [],
  };
}

export function getCloudAdminTrackerOverview(currentTokenRaw = '') {
  const currentToken = String(currentTokenRaw || '').trim();
  const currentSessionId = currentToken ? makeSessionPublicId(currentToken) : '';
  const nowMs = Date.now();
  const ONLINE_WINDOW_MS = 4 * 60 * 1000;

  const activeById = new Map();
  for (const s of listItems('admin_sessions')) {
    if (Date.parse(s.expiresAt || 0) <= nowMs) {
      void deleteItem('admin_sessions', s.token);
      continue;
    }
    const sid = s.sessionId || makeSessionPublicId(s.token);
    activeById.set(sid, s);
  }

  const sseBySessionId = new Set(
    Array.from(adminClients.values())
      .map((c) => c.sessionId)
      .filter(Boolean)
  );

  // Mescla sessões ativas + histórico recente sem expor tokens
  const mergedMap = new Map();
  for (const h of listItems('admin_login_history')) {
    const sid = h.sessionId || h.id;
    if (!sid) continue;
    mergedMap.set(sid, { ...h, sessionId: sid });
  }
  for (const [sid, s] of activeById.entries()) {
    const copy = { ...s, sessionId: sid };
    delete copy.token;
    mergedMap.set(sid, copy);
  }

  const adminSessions = Array.from(mergedMap.values())
    .map((item) => {
      const isActive = activeById.has(item.sessionId);
      const isCurrent = Boolean(currentSessionId && item.sessionId === currentSessionId);
      const lastMs = Date.parse(item.lastSeenAt || item.loginAt || item.createdAt || 0) || 0;
      const onlineNow =
        isActive &&
        (isCurrent || sseBySessionId.has(item.sessionId) || (lastMs > 0 && nowMs - lastMs <= ONLINE_WINDOW_MS));
      const status = isActive
        ? 'active'
        : item.status === 'revoked' || item.status === 'logged_out'
          ? item.status
          : 'expired';
      return {
        id: item.sessionId,
        adminUsername: item.username || 'admin',
        adminName: item.name || 'Administrador',
        adminRole: item.role || 'admin',
        source: 'cloud',
        ip: item.ip || '',
        isLocal: isPrivateCloudIp(item.ip),
        location: item.location || defaultCloudLocation(item.ip || ''),
        os: item.os || 'Sistema',
        browser: item.browser || 'Navegador',
        deviceType: item.deviceType || 'desktop',
        deviceName: item.deviceName || `${item.os || 'Sistema'} • ${item.browser || 'Navegador'}`,
        hostname: item.hostname || '',
        loggedInAt: item.loginAt || item.createdAt || '',
        lastActivityAt: item.lastSeenAt || item.loginAt || item.createdAt || '',
        expiresAt: item.expiresAt || '',
        revokedAt: item.revokedAt || '',
        revokedBy: item.revokedBy || '',
        status,
        isCurrentSession: isCurrent,
        onlineNow,
      };
    })
    .sort((a, b) => {
      if (a.isCurrentSession !== b.isCurrentSession) return a.isCurrentSession ? -1 : 1;
      if (a.onlineNow !== b.onlineNow) return a.onlineNow ? -1 : 1;
      if ((a.status === 'active') !== (b.status === 'active')) return a.status === 'active' ? -1 : 1;
      return String(b.lastActivityAt || b.loggedInAt || '').localeCompare(
        String(a.lastActivityAt || a.loggedInAt || '')
      );
    });

  const liveOta = listConnectedOtaClients();
  const userDevices = listLicenseUsers()
    .filter((u) => Boolean(u.boundMachineId || u.boundHostname || u.lastSeenAt))
    .map((u) => {
      const live = liveOta.find(
        (c) =>
          (u.boundMachineId && c.machineId && c.machineId === u.boundMachineId) ||
          (u.boundHostname && c.hostname && c.hostname.toLowerCase() === u.boundHostname.toLowerCase())
      );
      const lastMs = Date.parse(u.lastSeenAt || 0) || 0;
      const onlineNow = Boolean(live) || (lastMs > 0 && nowMs - lastMs <= 3 * 60 * 1000);
      return {
        userId: u.id,
        userName: u.name,
        studioName: u.studioName || '',
        licenseCode: u.licenseCode,
        planType: u.planType || (u.accessType === 'temporary' ? 'momentaneo' : 'vitalicio'),
        status: u.status,
        hostname: live?.hostname || u.boundHostname || 'PC Vinculado',
        machineId: u.boundMachineId || live?.machineId || '',
        ip: live?.ip || u.lastIp || '',
        location: live?.location || u.lastLocation || defaultCloudLocation(live?.ip || u.lastIp || ''),
        os: u.lastOs || 'Windows',
        browser: u.lastBrowser || 'Fluxo CAD Desktop',
        appVersion: live?.version || '',
        activatedAt: u.activatedAt || '',
        lastSeenAt: live ? new Date().toISOString() : u.lastSeenAt || '',
        onlineNow,
        deviceHistoryCount: Array.isArray(u.deviceHistory) ? u.deviceHistory.length : 0,
      };
    })
    .sort((a, b) => {
      if (a.onlineNow !== b.onlineNow) return a.onlineNow ? -1 : 1;
      return String(b.lastSeenAt || '').localeCompare(String(a.lastSeenAt || ''));
    });

  const failedLogins = listItems('admin_failed_logins').map((f) => ({
    id: f.id,
    kind: f.kind || 'admin_login_failed',
    severity: f.severity || 'danger',
    title: `Tentativa falha de login Admin (${f.username || 'desconhecido'})`,
    detail: `${f.deviceName || f.os || 'Dispositivo'} • IP ${f.ip} • ${f.location?.label || 'Localidade desconhecida'} — ${f.reason || ''}`,
    ip: f.ip || '',
    location: f.location || defaultCloudLocation(f.ip || ''),
    createdAt: f.createdAt || '',
  }));

  const antiPiracyFails = listAuditLogs(80)
    .filter((l) => ['machine_mismatch', 'wrong_code', 'banned_attempt', 'expired_attempt'].includes(l.eventType))
    .map((l) => ({
      id: l.id,
      kind: l.eventType,
      severity: l.eventType === 'machine_mismatch' ? 'danger' : 'warning',
      title:
        l.eventType === 'machine_mismatch'
          ? `Tentativa de clonar licença (${l.licenseCode})`
          : `Tentativa bloqueada (${l.eventType})`,
      detail: `${l.userName || l.hostname || 'PC'} • IP ${l.ip || '-'} — ${l.detail || ''}`,
      ip: l.ip || '',
      location: defaultCloudLocation(l.ip || ''),
      createdAt: l.createdAt || '',
    }));

  const failedAttempts = [...failedLogins, ...antiPiracyFails]
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
    .slice(0, 80);

  const blockedIps = listItems('blocked_ips').sort((a, b) =>
    String(b.blockedAt || '').localeCompare(String(a.blockedAt || ''))
  );

  return {
    ok: true,
    mode: 'cloud',
    currentSessionId,
    adminSessions,
    userDevices,
    connectedOtaClients: liveOta,
    failedAttempts,
    blockedIps,
    stats: {
      onlineAdminSessions: adminSessions.filter((s) => s.onlineNow).length,
      activeAdminSessions: adminSessions.filter((s) => s.status === 'active').length,
      totalAdminLogins: adminSessions.length,
      onlineUserDevices: userDevices.filter((u) => u.onlineNow).length,
      trackedUserDevices: userDevices.length,
      failedAttemptsCount: failedAttempts.length,
      blockedIpsCount: blockedIps.length,
    },
    generatedAt: new Date().toISOString(),
  };
}

export async function revokeCloudAdminSession(sessionId, actorName = 'Admin') {
  const cleanId = String(sessionId || '').trim();
  if (!cleanId) throw new Error('ID de sessão inválido.');
  const now = new Date().toISOString();
  let foundToken = null;
  for (const s of listItems('admin_sessions')) {
    const sid = s.sessionId || makeSessionPublicId(s.token);
    if (sid === cleanId) {
      foundToken = s.token;
      break;
    }
  }
  if (foundToken) {
    await deleteItem('admin_sessions', foundToken);
  }
  const hist = getItem('admin_login_history', cleanId);
  if (hist) {
    await putItem('admin_login_history', cleanId, {
      ...hist,
      status: 'revoked',
      revokedAt: now,
      revokedBy: actorName,
    });
  } else if (!foundToken) {
    throw new Error('Sessão administrativa não encontrada.');
  }

  for (const [id, c] of adminClients.entries()) {
    if (c.sessionId === cleanId) {
      try {
        c.res.write(
          `event: session_revoked\ndata: ${JSON.stringify({ reason: `Sessão desconectada por ${actorName}` })}\n\n`
        );
        c.res.end();
      } catch {
        // ignore
      }
      adminClients.delete(id);
    }
  }

  await logAuditEvent({
    eventType: 'admin_session_revoked',
    detail: `[${actorName}] Sessão Admin ${cleanId} desconectada remotamente.`,
  });
  broadcastOtaEvent('admin_tracker_changed', { action: 'session_revoked', sessionId: cleanId });
  return { ok: true, sessionId: cleanId, revokedActive: Boolean(foundToken) };
}

export async function revokeAllOtherCloudAdminSessions(currentTokenRaw, actorName = 'Admin') {
  const currentToken = String(currentTokenRaw || '').trim();
  const currentSessionId = currentToken ? makeSessionPublicId(currentToken) : '';
  const now = new Date().toISOString();
  let count = 0;

  for (const s of listItems('admin_sessions')) {
    const sid = s.sessionId || makeSessionPublicId(s.token);
    if (s.token === currentToken || sid === currentSessionId) continue;
    await deleteItem('admin_sessions', s.token);
    const hist = getItem('admin_login_history', sid);
    if (hist) {
      await putItem('admin_login_history', sid, {
        ...hist,
        status: 'revoked',
        revokedAt: now,
        revokedBy: actorName,
      });
    }
    count += 1;
  }

  for (const [id, c] of adminClients.entries()) {
    if (c.sessionId && c.sessionId === currentSessionId) continue;
    try {
      c.res.write(
        `event: session_revoked\ndata: ${JSON.stringify({ reason: `Todas as outras sessões Admin foram encerradas por ${actorName}` })}\n\n`
      );
      c.res.end();
    } catch {
      // ignore
    }
    adminClients.delete(id);
  }

  await logAuditEvent({
    eventType: 'admin_sessions_revoked_all',
    detail: `[${actorName}] ${count} outra(s) sessão(ões) administrativa(s) encerrada(s).`,
  });
  broadcastOtaEvent('admin_tracker_changed', { action: 'sessions_revoked_others', count });
  return { ok: true, revokedCount: count };
}

export async function disconnectCloudUserDevice(userId, actorName = 'Admin') {
  const existing = findLicenseUserById(userId);
  if (!existing) throw new Error('Usuário não encontrado.');
  const prevMachineId = existing.boundMachineId;
  const updated = await updateLicenseUser(userId, { unbindMachine: true }, actorName);
  let disconnectedSockets = 0;
  for (const [id, c] of otaClients.entries()) {
    if (
      (prevMachineId && c.machineId === prevMachineId) ||
      (existing.boundHostname && c.hostname && c.hostname.toLowerCase() === existing.boundHostname.toLowerCase())
    ) {
      try {
        c.res.write(
          `event: license_changed\ndata: ${JSON.stringify({ action: 'unbound', userId })}\n\n`
        );
        c.res.end();
      } catch {
        // ignore
      }
      otaClients.delete(id);
      disconnectedSockets += 1;
    }
  }
  return { ok: true, user: updated, disconnectedSockets };
}
