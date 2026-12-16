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
const otaClients = new Map(); // id -> { res, hostname, version, ip, connectedAt, machineId }
const adminClients = new Map(); // id -> { res, adminName, connectedAt }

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

  otaClients.set(id, { id, res, hostname, version, machineId, ip, connectedAt: new Date().toISOString() });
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

export function registerAdminSseClient(req, res, adminAccount) {
  const id = crypto.randomUUID();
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
      connectedClients: otaClients.size,
    })}\n\n`
  );
  adminClients.set(id, {
    id,
    res,
    adminName: adminAccount?.name || 'Admin',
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
  return Array.from(otaClients.values()).map(({ id, hostname, version, machineId, ip, connectedAt }) => ({
    id,
    hostname,
    version,
    machineId,
    ip,
    connectedAt,
  }));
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

  // Garante release OTA oficial v2.4.0 hospedada na CDN do GitHub Releases (GitOps)
  const existingReleases = listOtaReleases();
  const has240OrNewer = existingReleases.some((r) => {
    const v = String(r.version || '').replace(/^v/, '');
    return v === '2.4.0' || v.localeCompare('2.4.0', undefined, { numeric: true }) > 0;
  });
  if (!has240OrNewer) {
    await putItem('ota_releases', 'rel-2.4.0-github', {
      releaseId: 'rel-2.4.0-github',
      version: '2.4.0',
      notes:
        'v2.4.0: Studio Temas Totais & Efeitos de Tela FX (8 skins animadas em 60 FPS: Corações & Paixão, Super Dark Obsidian, Cerejeiras Sakura, Super Hacker Matrix, Super Futurista Holo, Aurora Boreal, Ouro Imperial VIP e Oceano Zen) + 10 novas extensões úteis (total 20 oficiais: Pomodoro CAD, Sons Ambiente Offline, Bloco de Notas & Snippets, Guia VITA/FDI/Materiais, Simulador de Margem, Guardião Ergonômico, Monitor PC, Templates WhatsApp Lab, Barra Rápida 1-Clique e Guardião de Backup .FXC).',
      publishedAt: '2026-12-16T17:43:44.889Z',
      publishedBy: 'Fluxo CAD Release Pipeline',
      centralHostname: 'Fluxo CAD Cloud (Render)',
      fileCount: 81,
      sizeBytes: 1758979,
      sha256: '8dc0b3b357f6b5669cdbc18a7c8257066e4e3ae46d9268e90f831adf69da39a3',
      downloadUrl:
        'https://github.com/euefrai/fluxo-cad-landing/releases/download/v2.4.0/fluxo-cad-ota-v2.4.0.bundle.gz',
      storedLocally: false,
      bundleFilename: 'fluxo-cad-ota-v2.4.0.bundle.gz',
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

export async function loginAdminCloud({ username = '', password = '' } = {}) {
  const cleanPw = String(password || '');
  const cleanUser = String(username || '').trim().toLowerCase();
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

  if (!matched) {
    return { ok: false, error: 'Credenciais de administrador incorretas.' };
  }

  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  const expiresAt = new Date(now + ADMIN_SESSION_TTL_MS).toISOString();
  await putItem('admin_sessions', token, {
    token,
    adminId: matched.id,
    username: matched.username,
    name: matched.name,
    role: matched.role,
    createdAt: new Date(now).toISOString(),
    expiresAt,
  });

  return {
    ok: true,
    token,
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
  return { session: sess, admin: sanitizeAdmin(acc), rawAdmin: acc };
}

export async function logoutAdminCloud(tokenRaw) {
  const token = String(tokenRaw || '').trim();
  if (token) await deleteItem('admin_sessions', token);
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

function hydrateUser(u) {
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

  const accessType = u.accessType === 'temporary' ? 'temporary' : 'lifetime';
  const expiresAt = String(u.expiresAt || '');
  const isExpired =
    accessType === 'temporary' && Boolean(expiresAt) && Number.isFinite(Date.parse(expiresAt))
      ? Date.parse(expiresAt) <= Date.now()
      : false;

  const out = {
    ...u,
    accessType,
    expiresAt,
    isExpired,
    features: normalizeFeatures(u.features),
    status,
    banReason,
    banUntil,
    bannedAt,
  };

  if (autoFixed) {
    void putItem('license_users', u.id, { ...out, updatedAt: new Date().toISOString() });
  }
  return out;
}

export function listLicenseUsers() {
  return listItems('license_users')
    .map(hydrateUser)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export function findLicenseUserById(id) {
  return hydrateUser(getItem('license_users', id));
}

export function findLicenseUserByCode(codeRaw) {
  const code = normalizeCode(codeRaw);
  const found = listItems('license_users').find((u) => normalizeCode(u.licenseCode) === code);
  return hydrateUser(found || null);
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
  const existing = findLicenseUserById(id);
  if (!existing) throw new Error('Usuário não encontrado.');

  const nextAccessType =
    patch.accessType !== undefined
      ? patch.accessType === 'temporary'
        ? 'temporary'
        : 'lifetime'
      : existing.accessType;

  let nextExpiresAt = existing.expiresAt;
  if (nextAccessType === 'lifetime') {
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
    nextAccessType === 'lifetime'
      ? 'vitalicio'
      : patch.planType
        ? String(patch.planType)
        : existing.planType === 'mensal' || existing.planType === 'anual'
          ? existing.planType
          : 'momentaneo';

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
    name: patch.name !== undefined ? String(patch.name).trim() || existing.name : existing.name,
    email: patch.email !== undefined ? String(patch.email).trim() : existing.email,
    phone: patch.phone !== undefined ? String(patch.phone).trim() : existing.phone,
    age: nextAge,
    studioName: patch.studioName !== undefined ? String(patch.studioName).trim() : existing.studioName,
    notes: patch.notes !== undefined ? String(patch.notes).trim() : existing.notes,
    paymentStatus: patch.paymentStatus !== undefined ? String(patch.paymentStatus) : existing.paymentStatus,
    accessType: nextAccessType,
    planType: nextPlanType,
    expiresAt: nextExpiresAt,
    features: patch.features !== undefined ? normalizeFeatures(patch.features) : existing.features,
    boundMachineId: patch.unbindMachine === true ? '' : existing.boundMachineId,
    boundHostname: patch.unbindMachine === true ? '' : existing.boundHostname,
    activatedAt: patch.unbindMachine === true ? '' : existing.activatedAt,
    updatedAt: new Date().toISOString(),
  };
  delete updated.isExpired;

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
  const updated = {
    ...user,
    name: String(name || '').trim() || user.name,
    email: String(email || '').trim() || user.email,
    phone: String(phone || '').trim() || user.phone,
    age: nextAge,
    studioName: String(studioName || '').trim() || user.studioName,
    boundMachineId: machineFingerprint,
    boundHostname: String(hostname || 'PC'),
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

export async function verifyHeartbeatOnCloud({ licenseCode, machineFingerprint, hostname }) {
  const user = findLicenseUserByCode(licenseCode);
  if (!user) {
    return { ok: false, exists: false, deleted: true, error: 'Conta excluída pelo administrador.' };
  }
  if (user.boundMachineId && machineFingerprint && user.boundMachineId !== machineFingerprint) {
    return {
      ok: false,
      exists: true,
      unbound: true,
      error: 'Licença desvinculada deste computador pelo administrador.',
    };
  }
  const updated = {
    ...user,
    boundHostname: String(hostname || '') || user.boundHostname,
    lastSeenAt: new Date().toISOString(),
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
