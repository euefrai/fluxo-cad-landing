import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const LANDING_ROOT = path.resolve(__dirname, '..');
export const CLOUD_DATA_DIR = path.resolve(
  process.env.CLOUD_DATA_DIR || path.join(LANDING_ROOT, '.cloud-data')
);
export const CLOUD_OTA_DIR = path.join(CLOUD_DATA_DIR, 'ota_bundles');
const FALLBACK_DB_FILE = path.join(CLOUD_DATA_DIR, 'central_db.json');

let pgPool = null;
let storageMode = 'disk'; // 'postgres' | 'disk'

// Cache sincronizado em memória de todas as coleções (leitura <1ms, escrita atômica em Postgres ou Disco)
const collections = new Map(); // collectionName -> Map<id, object>

function ensureCollection(name) {
  if (!collections.has(name)) collections.set(name, new Map());
  return collections.get(name);
}

function ensureDirs() {
  if (!fs.existsSync(CLOUD_DATA_DIR)) fs.mkdirSync(CLOUD_DATA_DIR, { recursive: true });
  if (!fs.existsSync(CLOUD_OTA_DIR)) fs.mkdirSync(CLOUD_OTA_DIR, { recursive: true });
}

function persistDiskSync() {
  ensureDirs();
  const obj = {};
  for (const [col, map] of collections.entries()) {
    obj[col] = Object.fromEntries(map.entries());
  }
  const tmp = `${FALLBACK_DB_FILE}.tmp.${process.pid}.${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  try {
    fs.renameSync(tmp, FALLBACK_DB_FILE);
  } catch {
    fs.copyFileSync(tmp, FALLBACK_DB_FILE);
    try {
      fs.unlinkSync(tmp);
    } catch {}
  }
}

export function getStorageInfo() {
  return {
    mode: storageMode,
    persistentCloudDb: storageMode === 'postgres',
    dataDir: CLOUD_DATA_DIR,
    otaDir: CLOUD_OTA_DIR,
  };
}

export async function initStorage() {
  ensureDirs();
  const dbUrl = String(process.env.DATABASE_URL || '').trim();

  if (dbUrl) {
    try {
      const pgMod = await import('pg');
      const Pool = pgMod.default?.Pool || pgMod.Pool;
      const isLocalPg = /localhost|127\.0\.0\.1/i.test(dbUrl);
      pgPool = new Pool({
        connectionString: dbUrl,
        ssl: isLocalPg ? false : { rejectUnauthorized: false },
        max: 10,
        idleTimeoutMillis: 30000,
      });

      await pgPool.query(`
        CREATE TABLE IF NOT EXISTS fluxo_central_store (
          collection TEXT NOT NULL,
          id TEXT NOT NULL,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (collection, id)
        );
        CREATE INDEX IF NOT EXISTS idx_fluxo_central_col ON fluxo_central_store(collection);
      `);

      const res = await pgPool.query('SELECT collection, id, payload FROM fluxo_central_store');
      collections.clear();
      for (const row of res.rows) {
        ensureCollection(String(row.collection)).set(String(row.id), row.payload);
      }
      storageMode = 'postgres';
      console.log(`[CLOUD DB] PostgreSQL conectado (${res.rows.length} registros carregados).`);
      return;
    } catch (err) {
      console.error('[CLOUD DB] Falha ao conectar PostgreSQL, usando fallback em disco:', err?.message || err);
      pgPool = null;
    }
  }

  // Fallback atômico em disco (local dev ou Render Persistent Disk)
  storageMode = 'disk';
  collections.clear();
  if (fs.existsSync(FALLBACK_DB_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(FALLBACK_DB_FILE, 'utf8'));
      for (const [col, entries] of Object.entries(parsed || {})) {
        const m = ensureCollection(col);
        for (const [id, val] of Object.entries(entries || {})) {
          m.set(id, val);
        }
      }
    } catch (err) {
      console.warn('[CLOUD DB] Arquivo local corrompido, iniciando limpo:', err?.message);
    }
  }
  console.log(`[CLOUD DB] Modo Disco/Local ativo em ${FALLBACK_DB_FILE}`);
}

export function getItem(collection, id) {
  return ensureCollection(collection).get(String(id)) || null;
}

export function listItems(collection) {
  return Array.from(ensureCollection(collection).values());
}

export async function putItem(collection, id, value) {
  const col = String(collection);
  const key = String(id);
  ensureCollection(col).set(key, value);

  if (pgPool) {
    await pgPool.query(
      `INSERT INTO fluxo_central_store (collection, id, payload, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (collection, id)
       DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [col, key, JSON.stringify(value)]
    );
  } else {
    persistDiskSync();
  }
  return value;
}

export async function deleteItem(collection, id) {
  const col = String(collection);
  const key = String(id);
  ensureCollection(col).delete(key);

  if (pgPool) {
    await pgPool.query('DELETE FROM fluxo_central_store WHERE collection = $1 AND id = $2', [col, key]);
  } else {
    persistDiskSync();
  }
  return true;
}

export async function clearCollection(collection) {
  const col = String(collection);
  ensureCollection(col).clear();

  if (pgPool) {
    await pgPool.query('DELETE FROM fluxo_central_store WHERE collection = $1', [col]);
  } else {
    persistDiskSync();
  }
  return true;
}

export function getMetaValue(key, fallback = null) {
  const entry = getItem('meta', key);
  return entry !== null && entry !== undefined ? entry.value : fallback;
}

export async function setMetaValue(key, value) {
  await putItem('meta', key, { value, updatedAt: new Date().toISOString() });
  return value;
}
