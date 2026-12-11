import type { SiteSettings } from '../src/types';
import {
  FALLBACK_DESIGNS,
  FALLBACK_PROJECTS,
  FALLBACK_SITE_SETTINGS,
  FALLBACK_TESTIMONIALS,
} from '../src/data/fallbackData';

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: {
    last_row_id?: number;
    changes?: number;
  };
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<Array<D1Result<T>>>;
}

export interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
  DB?: D1Database;
  BACKEND_ORIGIN?: string;
  ADMIN_PASSCODE?: string;
  APP_URL?: string;
  ALLOWED_ORIGINS?: string;
}

const MAX_PROJECTS = 10;
const MAX_DESIGNS = 30;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12;

const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// ---------------- Web Crypto Helpers ----------------

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  if (!hex || hex.length % 2 !== 0) return new Uint8Array(new ArrayBuffer(0));
  const out = new Uint8Array(new ArrayBuffer(hex.length / 2));
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bytesToHex(new Uint8Array(digest));
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPasswordWeb(
  password: string,
  salt?: string,
): Promise<{ salt: string; hash: string }> {
  const usedSalt = salt || randomHex(16);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(usedSalt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return {
    salt: usedSalt,
    hash: `pbkdf2$${bytesToHex(new Uint8Array(bits))}`,
  };
}

async function verifyPasswordWeb(
  password: string,
  salt: string,
  storedHash: string,
): Promise<boolean> {
  if (!storedHash.startsWith('pbkdf2$')) return false;
  const expectedHex = storedHash.slice('pbkdf2$'.length);
  const { hash } = await hashPasswordWeb(password, salt);
  const actualHex = hash.slice('pbkdf2$'.length);
  return timingSafeEqualBytes(hexToBytes(actualHex), hexToBytes(expectedHex));
}

async function verifyEnvPasscodeWeb(candidate: string, envPasscode: string): Promise<boolean> {
  const a = hexToBytes(await sha256Hex(candidate));
  const b = hexToBytes(await sha256Hex(envPasscode));
  return timingSafeEqualBytes(a, b);
}

// ---------------- Sanitization & Row Mappers ----------------

function clampString(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function sanitizeUrl(input: unknown, allowRelative = false): string {
  if (typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (trimmed === '/vet' || trimmed === '/veterinary') {
    return trimmed;
  }
  if (allowRelative && (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/'))) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function sanitizeImageSrc(input: unknown): string {
  return sanitizeUrl(input, true);
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || `project-${randomHex(3)}`;
}

function parseJsonArray(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === 'string');
    }
    return [];
  } catch {
    return [];
  }
}

function mapProjectRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title_en: String(row.title_en),
    title_ar: String(row.title_ar),
    category_en: String(row.category_en),
    category_ar: String(row.category_ar),
    description_en: String(row.description_en),
    description_ar: String(row.description_ar),
    cover_image: String(row.cover_image || ''),
    gallery_images: parseJsonArray(row.gallery_images),
    technologies: parseJsonArray(row.technologies),
    live_url: String(row.live_url || ''),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order),
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || ''),
  };
}

function mapDesignRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    title_en: String(row.title_en),
    title_ar: String(row.title_ar),
    category_en: String(row.category_en),
    category_ar: String(row.category_ar),
    description_en: String(row.description_en || ''),
    description_ar: String(row.description_ar || ''),
    image_url: String(row.image_url),
    tools: parseJsonArray(row.tools),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order),
    created_at: String(row.created_at || ''),
  };
}

function mapTestimonialRow(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    client_name_en: String(row.client_name_en),
    client_name_ar: String(row.client_name_ar),
    role_en: String(row.role_en),
    role_ar: String(row.role_ar),
    company_en: String(row.company_en),
    company_ar: String(row.company_ar),
    project_name: String(row.project_name || ''),
    quote_en: String(row.quote_en),
    quote_ar: String(row.quote_ar),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order),
    created_at: String(row.created_at || ''),
  };
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ---------------- CORS & Response Helpers ----------------

function isAllowedOrigin(origin: string, env: WorkerEnv): boolean {
  const allowlist = new Set<string>(['https://nexaura.pages.dev']);
  if (env.APP_URL) {
    try {
      allowlist.add(new URL(env.APP_URL).origin);
    } catch {
      // ignore invalid URL
    }
  }
  if (env.ALLOWED_ORIGINS) {
    for (const raw of env.ALLOWED_ORIGINS.split(',')) {
      const candidate = raw.trim();
      if (!candidate) continue;
      try {
        allowlist.add(new URL(candidate).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }
  if (allowlist.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.workers.dev') || parsed.hostname.endsWith('.pages.dev'))
    );
  } catch {
    return false;
  }
}

function buildHeaders(
  request: Request,
  env: WorkerEnv,
  extra?: Record<string, string>,
): Headers {
  const headers = new Headers(extra);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(key)) headers.set(key, value);
  }
  const origin = request.headers.get('origin');
  if (origin && isAllowedOrigin(origin, env)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }
  return headers;
}

function jsonResponse(
  request: Request,
  env: WorkerEnv,
  data: unknown,
  status = 200,
): Response {
  const headers = buildHeaders(request, env, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  return new Response(JSON.stringify(data), { status, headers });
}

async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const parsed = await request.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

// ---------------- Rate Limiter (Per-Isolate) ----------------

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

// ---------------- D1 Schema & Auto-Seeding ----------------

let d1InitPromise: Promise<void> | null = null;

async function ensureD1Initialized(db: D1Database): Promise<void> {
  if (!d1InitPromise) {
    d1InitPromise = (async () => {
      await db.batch([
        db.prepare(`
          CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT NOT NULL UNIQUE,
            title_en TEXT NOT NULL,
            title_ar TEXT NOT NULL,
            category_en TEXT NOT NULL,
            category_ar TEXT NOT NULL,
            description_en TEXT NOT NULL,
            description_ar TEXT NOT NULL,
            cover_image TEXT NOT NULL DEFAULT '',
            gallery_images TEXT NOT NULL DEFAULT '[]',
            technologies TEXT NOT NULL DEFAULT '[]',
            live_url TEXT NOT NULL DEFAULT '',
            is_published INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now')),
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS contact_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL,
            project_type TEXT NOT NULL,
            message TEXT NOT NULL,
            status TEXT NOT NULL DEFAULT 'new',
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS site_settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS admin_credentials (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            updated_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS admin_sessions (
            token_hash TEXT PRIMARY KEY,
            expires_at INTEGER NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS analytics_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            target_id TEXT NOT NULL DEFAULT '',
            visitor_hash TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS designs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title_en TEXT NOT NULL,
            title_ar TEXT NOT NULL,
            category_en TEXT NOT NULL,
            category_ar TEXT NOT NULL,
            description_en TEXT NOT NULL DEFAULT '',
            description_ar TEXT NOT NULL DEFAULT '',
            image_url TEXT NOT NULL,
            tools TEXT NOT NULL DEFAULT '[]',
            is_published INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS testimonials (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            client_name_en TEXT NOT NULL,
            client_name_ar TEXT NOT NULL,
            role_en TEXT NOT NULL,
            role_ar TEXT NOT NULL,
            company_en TEXT NOT NULL,
            company_ar TEXT NOT NULL,
            project_name TEXT NOT NULL DEFAULT '',
            quote_en TEXT NOT NULL,
            quote_ar TEXT NOT NULL,
            is_published INTEGER NOT NULL DEFAULT 1,
            sort_order INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
        db.prepare(`
          CREATE TABLE IF NOT EXISTS uploaded_media (
            filename TEXT PRIMARY KEY,
            mime_type TEXT NOT NULL,
            data_base64 TEXT NOT NULL,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
          )
        `),
      ]);

      await db
        .prepare('INSERT OR IGNORE INTO site_settings (key, value) VALUES (?, ?)')
        .bind('main', JSON.stringify(FALLBACK_SITE_SETTINGS))
        .run();

      const pCount = await db
        .prepare('SELECT COUNT(*) as count FROM projects')
        .first<{ count: number }>();
      if ((pCount?.count ?? 0) === 0) {
        await db.batch(
          FALLBACK_PROJECTS.map((p) =>
            db
              .prepare(
                `INSERT OR IGNORE INTO projects (
                  slug, title_en, title_ar, category_en, category_ar,
                  description_en, description_ar, cover_image, gallery_images,
                  technologies, live_url, is_published, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              )
              .bind(
                p.slug,
                p.title_en,
                p.title_ar,
                p.category_en,
                p.category_ar,
                p.description_en,
                p.description_ar,
                p.cover_image,
                JSON.stringify(p.gallery_images),
                JSON.stringify(p.technologies),
                p.live_url,
                p.is_published ? 1 : 0,
                p.sort_order,
              ),
          ),
        );
      }

      const dCount = await db
        .prepare('SELECT COUNT(*) as count FROM designs')
        .first<{ count: number }>();
      if ((dCount?.count ?? 0) === 0) {
        await db.batch(
          FALLBACK_DESIGNS.map((d) =>
            db
              .prepare(
                `INSERT OR IGNORE INTO designs (
                  title_en, title_ar, category_en, category_ar,
                  description_en, description_ar, image_url, tools,
                  is_published, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              )
              .bind(
                d.title_en,
                d.title_ar,
                d.category_en,
                d.category_ar,
                d.description_en,
                d.description_ar,
                d.image_url,
                JSON.stringify(d.tools),
                d.is_published ? 1 : 0,
                d.sort_order,
              ),
          ),
        );
      }

      const tCount = await db
        .prepare('SELECT COUNT(*) as count FROM testimonials')
        .first<{ count: number }>();
      if ((tCount?.count ?? 0) === 0) {
        await db.batch(
          FALLBACK_TESTIMONIALS.map((t) =>
            db
              .prepare(
                `INSERT OR IGNORE INTO testimonials (
                  client_name_en, client_name_ar, role_en, role_ar,
                  company_en, company_ar, project_name, quote_en, quote_ar,
                  is_published, sort_order
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              )
              .bind(
                t.client_name_en,
                t.client_name_ar,
                t.role_en,
                t.role_ar,
                t.company_en,
                t.company_ar,
                t.project_name,
                t.quote_en,
                t.quote_ar,
                t.is_published ? 1 : 0,
                t.sort_order,
              ),
          ),
        );
      }
    })().catch((err) => {
      d1InitPromise = null;
      throw err;
    });
  }
  await d1InitPromise;
}

// ---------------- Auth Helpers ----------------

async function issueSessionToken(db: D1Database): Promise<string> {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  await db.batch([
    db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').bind(Date.now()),
    db
      .prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)')
      .bind(tokenHash, expiresAt),
  ]);
  return rawToken;
}

async function verifySessionToken(
  db: D1Database,
  authHeader: string | null,
): Promise<boolean> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ?')
    .bind(tokenHash)
    .first<{ expires_at: number }>();
  if (!row) return false;
  if (row.expires_at < Date.now()) {
    await db
      .prepare('DELETE FROM admin_sessions WHERE token_hash = ?')
      .bind(tokenHash)
      .run();
    return false;
  }
  return true;
}

// ---------------- Main Worker API Router ----------------

export async function handleWorkerApiRequest(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildHeaders(request, env),
    });
  }

  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    return jsonResponse(request, env, {
      ok: true,
      runtime: 'cloudflare-worker',
      d1Bound: Boolean(env.DB),
    });
  }

  // If D1 is not bound yet, still serve public site-data gracefully from fallback constants
  if (!env.DB) {
    if (pathname === '/api/site-data' && method === 'GET') {
      return jsonResponse(request, env, {
        settings: FALLBACK_SITE_SETTINGS,
        projects: FALLBACK_PROJECTS,
        designs: FALLBACK_DESIGNS,
        testimonials: FALLBACK_TESTIMONIALS,
      });
    }
    return jsonResponse(
      request,
      env,
      {
        error:
          'Cloudflare D1 binding "DB" is not configured yet. Create nexaura-db, add its database_id to wrangler.jsonc, and run schema.sql.',
      },
      503,
    );
  }

  const db = env.DB;
  await ensureD1Initialized(db);

  // ---------------- Uploaded Media Serving ----------------
  if (pathname.startsWith('/uploads/') && method === 'GET') {
    const filename = pathname.slice('/uploads/'.length);
    if (!/^[a-f0-9]+\.(jpg|png|webp)$/.test(filename)) {
      return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
    }
    const row = await db
      .prepare('SELECT mime_type, data_base64 FROM uploaded_media WHERE filename = ?')
      .bind(filename)
      .first<{ mime_type: string; data_base64: string }>();
    if (!row) {
      return new Response('Not Found', { status: 404, headers: SECURITY_HEADERS });
    }
    const bytes = base64ToUint8Array(row.data_base64);
    return new Response(bytes as unknown as BodyInit, {
      status: 200,
      headers: buildHeaders(request, env, {
        'Content-Type': row.mime_type,
        'Cache-Control': 'public, max-age=31536000, immutable',
      }),
    });
  }

  // ---------------- Public Endpoints ----------------
  if (pathname === '/api/site-data' && method === 'GET') {
    const row = await db
      .prepare('SELECT value FROM site_settings WHERE key = ?')
      .bind('main')
      .first<{ value: string }>();
    let settings: SiteSettings = FALLBACK_SITE_SETTINGS;
    if (row?.value) {
      try {
        settings = { ...FALLBACK_SITE_SETTINGS, ...JSON.parse(row.value) };
      } catch {
        settings = FALLBACK_SITE_SETTINGS;
      }
    }

    const [projRes, designRes, testimonialRes] = await Promise.all([
      db
        .prepare(
          'SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT ?',
        )
        .bind(MAX_PROJECTS)
        .all(),
      db
        .prepare(
          'SELECT * FROM designs WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT ?',
        )
        .bind(MAX_DESIGNS)
        .all(),
      db
        .prepare(
          'SELECT * FROM testimonials WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT 24',
        )
        .all(),
    ]);

    return jsonResponse(request, env, {
      settings,
      projects: projRes.results.map(mapProjectRow),
      designs: designRes.results.map(mapDesignRow),
      testimonials: testimonialRes.results.map(mapTestimonialRow),
    });
  }

  if (pathname === '/api/analytics/track' && method === 'POST') {
    const body = await readJsonBody(request);
    const eventType = clampString(body?.event_type, 40);
    const targetId = clampString(body?.target_id, 80);
    if (!['page_view', 'project_view'].includes(eventType)) {
      return jsonResponse(request, env, { error: 'Invalid event type' }, 400);
    }
    const daySalt = new Date().toISOString().slice(0, 10);
    const ip =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for') ||
      'unknown';
    const ua = request.headers.get('user-agent') || '';
    const visitorHash = (await sha256Hex(`${ip}:${ua}:${daySalt}`)).slice(0, 16);

    await db
      .prepare('INSERT INTO analytics_events (event_type, target_id, visitor_hash) VALUES (?, ?, ?)')
      .bind(eventType, targetId, visitorHash)
      .run();

    return jsonResponse(request, env, { ok: true });
  }

  if (pathname === '/api/contact' && method === 'POST') {
    const body = await readJsonBody(request);
    const name = clampString(body?.name, 120);
    const email = clampString(body?.email, 160);
    const projectType = clampString(body?.project_type, 100);
    const message = clampString(body?.message, 3000);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (name.length < 2) {
      return jsonResponse(request, env, { error: 'Please enter your name.' }, 400);
    }
    if (!emailRegex.test(email)) {
      return jsonResponse(request, env, { error: 'Please enter a valid email address.' }, 400);
    }
    if (!projectType) {
      return jsonResponse(request, env, { error: 'Please select a project type.' }, 400);
    }
    if (message.length < 10) {
      return jsonResponse(
        request,
        env,
        { error: 'Please provide a brief project description (at least 10 characters).' },
        400,
      );
    }

    const res = await db
      .prepare(
        'INSERT INTO contact_requests (name, email, project_type, message) VALUES (?, ?, ?, ?)',
      )
      .bind(name, email, projectType, message)
      .run();

    await db
      .prepare('INSERT INTO analytics_events (event_type, target_id, visitor_hash) VALUES (?, ?, ?)')
      .bind('contact_submit', projectType, '')
      .run();

    return jsonResponse(
      request,
      env,
      { id: Number(res.meta?.last_row_id || 0), ok: true },
      201,
    );
  }

  // ---------------- Admin Auth Endpoints ----------------
  const envPass = (env.ADMIN_PASSCODE || '').trim();

  if (pathname === '/api/admin/status' && method === 'GET') {
    const cred = await db
      .prepare('SELECT id FROM admin_credentials WHERE id = 1')
      .first();
    const configured = Boolean(envPass) || Boolean(cred);
    const authenticated = await verifySessionToken(
      db,
      request.headers.get('authorization'),
    );
    return jsonResponse(request, env, {
      configured,
      envOverride: Boolean(envPass),
      authenticated,
    });
  }

  if (pathname === '/api/admin/bootstrap' && method === 'POST') {
    if (envPass) {
      return jsonResponse(
        request,
        env,
        { error: 'Admin passcode is managed via server environment configuration.' },
        403,
      );
    }
    const body = await readJsonBody(request);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (password.length < 6 || password.length > 128) {
      return jsonResponse(
        request,
        env,
        { error: 'Password must be between 6 and 128 characters.' },
        400,
      );
    }

    const existing = await db
      .prepare('SELECT id FROM admin_credentials WHERE id = 1')
      .first();
    if (existing) {
      return jsonResponse(
        request,
        env,
        { error: 'Admin password has already been configured.' },
        409,
      );
    }

    const { salt, hash } = await hashPasswordWeb(password);
    const insertRes = await db
      .prepare('INSERT OR IGNORE INTO admin_credentials (id, salt, password_hash) VALUES (1, ?, ?)')
      .bind(salt, hash)
      .run();

    if ((insertRes.meta?.changes ?? 0) === 0) {
      return jsonResponse(
        request,
        env,
        { error: 'Admin password has already been configured.' },
        409,
      );
    }

    const token = await issueSessionToken(db);
    return jsonResponse(request, env, { token }, 201);
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    const ip =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for') ||
      'unknown';
    if (!checkLoginRateLimit(ip)) {
      return jsonResponse(
        request,
        env,
        { error: 'Too many login attempts. Please try again later.' },
        429,
      );
    }

    const body = await readJsonBody(request);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      return jsonResponse(request, env, { error: 'Password is required.' }, 400);
    }

    if (envPass) {
      if (!(await verifyEnvPasscodeWeb(password, envPass))) {
        return jsonResponse(request, env, { error: 'Invalid password.' }, 401);
      }
      loginAttempts.delete(ip);
      const token = await issueSessionToken(db);
      return jsonResponse(request, env, { token });
    }

    const cred = await db
      .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
      .first<{ salt: string; password_hash: string }>();
    if (!cred) {
      return jsonResponse(
        request,
        env,
        { error: 'Owner password not configured yet.' },
        409,
      );
    }

    if (!(await verifyPasswordWeb(password, cred.salt, cred.password_hash))) {
      return jsonResponse(request, env, { error: 'Invalid password.' }, 401);
    }

    loginAttempts.delete(ip);
    const token = await issueSessionToken(db);
    return jsonResponse(request, env, { token });
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const tokenHash = await sha256Hex(authHeader.slice('Bearer '.length).trim());
      await db
        .prepare('DELETE FROM admin_sessions WHERE token_hash = ?')
        .bind(tokenHash)
        .run();
    }
    return jsonResponse(request, env, { ok: true });
  }

  // ---------------- Require Admin Authentication ----------------
  if (pathname.startsWith('/api/admin/')) {
    const isAuthed = await verifySessionToken(
      db,
      request.headers.get('authorization'),
    );
    if (!isAuthed) {
      return jsonResponse(
        request,
        env,
        { error: 'Unauthorized. Valid owner session required.' },
        401,
      );
    }

    if (pathname === '/api/admin/change-password' && method === 'POST') {
      if (envPass) {
        return jsonResponse(
          request,
          env,
          {
            error:
              'Password is controlled by the ADMIN_PASSCODE Worker secret. Update it via wrangler secret put.',
          },
          400,
        );
      }
      const body = await readJsonBody(request);
      const currentPassword =
        typeof body?.currentPassword === 'string' ? body.currentPassword : '';
      const newPassword =
        typeof body?.newPassword === 'string' ? body.newPassword : '';
      if (newPassword.length < 6 || newPassword.length > 128) {
        return jsonResponse(
          request,
          env,
          { error: 'New password must be between 6 and 128 characters.' },
          400,
        );
      }

      const cred = await db
        .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
        .first<{ salt: string; password_hash: string }>();
      if (!cred || !(await verifyPasswordWeb(currentPassword, cred.salt, cred.password_hash))) {
        return jsonResponse(request, env, { error: 'Current password is incorrect.' }, 401);
      }

      const { salt, hash } = await hashPasswordWeb(newPassword);
      await db
        .prepare(
          "UPDATE admin_credentials SET salt = ?, password_hash = ?, updated_at = datetime('now') WHERE id = 1",
        )
        .bind(salt, hash)
        .run();

      return jsonResponse(request, env, { ok: true });
    }

    // ---- Projects CRUD ----
    if (pathname === '/api/admin/projects' && method === 'GET') {
      const res = await db
        .prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC')
        .all();
      return jsonResponse(request, env, {
        projects: res.results.map(mapProjectRow),
        maxProjects: MAX_PROJECTS,
      });
    }

    if (pathname === '/api/admin/projects' && method === 'POST') {
      const countRow = await db
        .prepare('SELECT COUNT(*) as count FROM projects')
        .first<{ count: number }>();
      if ((countRow?.count ?? 0) >= MAX_PROJECTS) {
        return jsonResponse(
          request,
          env,
          { error: `Maximum portfolio limit of ${MAX_PROJECTS} projects reached.` },
          400,
        );
      }

      const body = await readJsonBody(request);
      const title_en = clampString(body?.title_en, 160);
      const title_ar = clampString(body?.title_ar, 160) || title_en;
      const category_en = clampString(body?.category_en, 100);
      const category_ar = clampString(body?.category_ar, 100) || category_en;
      const description_en = clampString(body?.description_en, 4000);
      const description_ar = clampString(body?.description_ar, 4000) || description_en;
      const cover_image = sanitizeImageSrc(body?.cover_image);
      const live_url = sanitizeUrl(body?.live_url, false);
      const is_published = body?.is_published === false ? 0 : 1;

      const gallery_images = (Array.isArray(body?.gallery_images) ? body.gallery_images : [])
        .map((item) => sanitizeImageSrc(item))
        .filter(Boolean)
        .slice(0, 12);
      const technologies = (Array.isArray(body?.technologies) ? body.technologies : [])
        .map((item) => clampString(item, 48))
        .filter(Boolean)
        .slice(0, 16);

      if (!title_en || !category_en || !description_en) {
        return jsonResponse(
          request,
          env,
          { error: 'Title, category, and description are required.' },
          400,
        );
      }

      let slug = slugify(title_en);
      const slugExists = await db
        .prepare('SELECT id FROM projects WHERE slug = ?')
        .bind(slug)
        .first();
      if (slugExists) {
        slug = `${slug}-${randomHex(2)}`;
      }

      const maxOrder = await db
        .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM projects')
        .first<{ max_order: number }>();

      const insertRes = await db
        .prepare(
          `INSERT INTO projects (
            slug, title_en, title_ar, category_en, category_ar,
            description_en, description_ar, cover_image, gallery_images,
            technologies, live_url, is_published, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          slug,
          title_en,
          title_ar,
          category_en,
          category_ar,
          description_en,
          description_ar,
          cover_image,
          JSON.stringify(gallery_images),
          JSON.stringify(technologies),
          live_url,
          is_published,
          (maxOrder?.max_order ?? 0) + 1,
        )
        .run();

      const created = await db
        .prepare('SELECT * FROM projects WHERE id = ?')
        .bind(Number(insertRes.meta?.last_row_id))
        .first();
      return jsonResponse(
        request,
        env,
        { project: created ? mapProjectRow(created) : null },
        201,
      );
    }

    if (pathname === '/api/admin/projects/reorder' && method === 'PATCH') {
      const body = await readJsonBody(request);
      const ids = (Array.isArray(body?.orderedIds) ? body.orderedIds : []).filter(
        (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
      );
      if (ids.length > 0) {
        await db.batch(
          ids.map((id, idx) =>
            db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?').bind(idx + 1, id),
          ),
        );
      }
      const res = await db
        .prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC')
        .all();
      return jsonResponse(request, env, {
        projects: res.results.map(mapProjectRow),
      });
    }

    const projectIdMatch = pathname.match(/^\/api\/admin\/projects\/(\d+)$/);
    if (projectIdMatch) {
      const id = Number(projectIdMatch[1]);
      if (method === 'PUT') {
        const existing = await db.prepare('SELECT id FROM projects WHERE id = ?').bind(id).first();
        if (!existing) {
          return jsonResponse(request, env, { error: 'Project not found.' }, 404);
        }
        const body = await readJsonBody(request);
        const title_en = clampString(body?.title_en, 160);
        const title_ar = clampString(body?.title_ar, 160) || title_en;
        const category_en = clampString(body?.category_en, 100);
        const category_ar = clampString(body?.category_ar, 100) || category_en;
        const description_en = clampString(body?.description_en, 4000);
        const description_ar = clampString(body?.description_ar, 4000) || description_en;
        const cover_image = sanitizeImageSrc(body?.cover_image);
        const live_url = sanitizeUrl(body?.live_url, false);
        const is_published = body?.is_published === false ? 0 : 1;

        const gallery_images = (Array.isArray(body?.gallery_images) ? body.gallery_images : [])
          .map((item) => sanitizeImageSrc(item))
          .filter(Boolean)
          .slice(0, 12);
        const technologies = (Array.isArray(body?.technologies) ? body.technologies : [])
          .map((item) => clampString(item, 48))
          .filter(Boolean)
          .slice(0, 16);

        if (!title_en || !category_en || !description_en) {
          return jsonResponse(
            request,
            env,
            { error: 'Title, category, and description are required.' },
            400,
          );
        }

        await db
          .prepare(
            `UPDATE projects SET
              title_en = ?, title_ar = ?, category_en = ?, category_ar = ?,
              description_en = ?, description_ar = ?, cover_image = ?,
              gallery_images = ?, technologies = ?, live_url = ?,
              is_published = ?, updated_at = datetime('now')
            WHERE id = ?`,
          )
          .bind(
            title_en,
            title_ar,
            category_en,
            category_ar,
            description_en,
            description_ar,
            cover_image,
            JSON.stringify(gallery_images),
            JSON.stringify(technologies),
            live_url,
            is_published,
            id,
          )
          .run();

        const updated = await db.prepare('SELECT * FROM projects WHERE id = ?').bind(id).first();
        return jsonResponse(request, env, {
          project: updated ? mapProjectRow(updated) : null,
        });
      }

      if (method === 'DELETE') {
        const delRes = await db.prepare('DELETE FROM projects WHERE id = ?').bind(id).run();
        if ((delRes.meta?.changes ?? 0) === 0) {
          return jsonResponse(request, env, { error: 'Project not found.' }, 404);
        }
        return jsonResponse(request, env, { ok: true });
      }
    }

    // ---- Designs CRUD ----
    if (pathname === '/api/admin/designs' && method === 'GET') {
      const res = await db
        .prepare('SELECT * FROM designs ORDER BY sort_order ASC, id ASC')
        .all();
      return jsonResponse(request, env, {
        designs: res.results.map(mapDesignRow),
        maxDesigns: MAX_DESIGNS,
      });
    }

    if (pathname === '/api/admin/designs' && method === 'POST') {
      const countRow = await db
        .prepare('SELECT COUNT(*) as count FROM designs')
        .first<{ count: number }>();
      if ((countRow?.count ?? 0) >= MAX_DESIGNS) {
        return jsonResponse(
          request,
          env,
          { error: `Maximum limit of ${MAX_DESIGNS} designs reached.` },
          400,
        );
      }

      const body = await readJsonBody(request);
      const title_en = clampString(body?.title_en, 160);
      const title_ar = clampString(body?.title_ar, 160) || title_en;
      const category_en = clampString(body?.category_en, 100);
      const category_ar = clampString(body?.category_ar, 100) || category_en;
      const description_en = clampString(body?.description_en, 2000);
      const description_ar = clampString(body?.description_ar, 2000) || description_en;
      const image_url = sanitizeImageSrc(body?.image_url);
      const is_published = body?.is_published === false ? 0 : 1;
      const tools = (Array.isArray(body?.tools) ? body.tools : [])
        .map((item) => clampString(item, 48))
        .filter(Boolean)
        .slice(0, 10);

      if (!title_en || !category_en || !image_url) {
        return jsonResponse(
          request,
          env,
          { error: 'Title, category, and design image are required.' },
          400,
        );
      }

      const maxOrder = await db
        .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM designs')
        .first<{ max_order: number }>();

      const insertRes = await db
        .prepare(
          `INSERT INTO designs (
            title_en, title_ar, category_en, category_ar,
            description_en, description_ar, image_url, tools,
            is_published, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          title_en,
          title_ar,
          category_en,
          category_ar,
          description_en,
          description_ar,
          image_url,
          JSON.stringify(tools),
          is_published,
          (maxOrder?.max_order ?? 0) + 1,
        )
        .run();

      const created = await db
        .prepare('SELECT * FROM designs WHERE id = ?')
        .bind(Number(insertRes.meta?.last_row_id))
        .first();
      return jsonResponse(
        request,
        env,
        { design: created ? mapDesignRow(created) : null },
        201,
      );
    }

    if (pathname === '/api/admin/designs/reorder' && method === 'PATCH') {
      const body = await readJsonBody(request);
      const ids = (Array.isArray(body?.orderedIds) ? body.orderedIds : []).filter(
        (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
      );
      if (ids.length > 0) {
        await db.batch(
          ids.map((id, idx) =>
            db.prepare('UPDATE designs SET sort_order = ? WHERE id = ?').bind(idx + 1, id),
          ),
        );
      }
      const res = await db
        .prepare('SELECT * FROM designs ORDER BY sort_order ASC, id ASC')
        .all();
      return jsonResponse(request, env, {
        designs: res.results.map(mapDesignRow),
      });
    }

    const designIdMatch = pathname.match(/^\/api\/admin\/designs\/(\d+)$/);
    if (designIdMatch) {
      const id = Number(designIdMatch[1]);
      if (method === 'PUT') {
        const existing = await db.prepare('SELECT id FROM designs WHERE id = ?').bind(id).first();
        if (!existing) {
          return jsonResponse(request, env, { error: 'Design not found.' }, 404);
        }
        const body = await readJsonBody(request);
        const title_en = clampString(body?.title_en, 160);
        const title_ar = clampString(body?.title_ar, 160) || title_en;
        const category_en = clampString(body?.category_en, 100);
        const category_ar = clampString(body?.category_ar, 100) || category_en;
        const description_en = clampString(body?.description_en, 2000);
        const description_ar = clampString(body?.description_ar, 2000) || description_en;
        const image_url = sanitizeImageSrc(body?.image_url);
        const is_published = body?.is_published === false ? 0 : 1;
        const tools = (Array.isArray(body?.tools) ? body.tools : [])
          .map((item) => clampString(item, 48))
          .filter(Boolean)
          .slice(0, 10);

        if (!title_en || !category_en || !image_url) {
          return jsonResponse(
            request,
            env,
            { error: 'Title, category, and design image are required.' },
            400,
          );
        }

        await db
          .prepare(
            `UPDATE designs SET
              title_en = ?, title_ar = ?, category_en = ?, category_ar = ?,
              description_en = ?, description_ar = ?, image_url = ?,
              tools = ?, is_published = ?
            WHERE id = ?`,
          )
          .bind(
            title_en,
            title_ar,
            category_en,
            category_ar,
            description_en,
            description_ar,
            image_url,
            JSON.stringify(tools),
            is_published,
            id,
          )
          .run();

        const updated = await db.prepare('SELECT * FROM designs WHERE id = ?').bind(id).first();
        return jsonResponse(request, env, {
          design: updated ? mapDesignRow(updated) : null,
        });
      }

      if (method === 'DELETE') {
        const delRes = await db.prepare('DELETE FROM designs WHERE id = ?').bind(id).run();
        if ((delRes.meta?.changes ?? 0) === 0) {
          return jsonResponse(request, env, { error: 'Design not found.' }, 404);
        }
        return jsonResponse(request, env, { ok: true });
      }
    }

    // ---- Testimonials CRUD ----
    if (pathname === '/api/admin/testimonials' && method === 'GET') {
      const res = await db
        .prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC')
        .all();
      return jsonResponse(request, env, {
        testimonials: res.results.map(mapTestimonialRow),
      });
    }

    if (pathname === '/api/admin/testimonials' && method === 'POST') {
      const body = await readJsonBody(request);
      const client_name_en = clampString(body?.client_name_en, 120);
      const client_name_ar = clampString(body?.client_name_ar, 120) || client_name_en;
      const role_en = clampString(body?.role_en, 120);
      const role_ar = clampString(body?.role_ar, 120) || role_en;
      const company_en = clampString(body?.company_en, 120);
      const company_ar = clampString(body?.company_ar, 120) || company_en;
      const project_name = clampString(body?.project_name, 80);
      const quote_en = clampString(body?.quote_en, 1500);
      const quote_ar = clampString(body?.quote_ar, 1500) || quote_en;
      const is_published = body?.is_published === false ? 0 : 1;

      if (!client_name_en || !quote_en) {
        return jsonResponse(
          request,
          env,
          { error: 'Client name and testimonial quote are required.' },
          400,
        );
      }

      const maxOrder = await db
        .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM testimonials')
        .first<{ max_order: number }>();

      const insertRes = await db
        .prepare(
          `INSERT INTO testimonials (
            client_name_en, client_name_ar, role_en, role_ar,
            company_en, company_ar, project_name, quote_en, quote_ar,
            is_published, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          client_name_en,
          client_name_ar,
          role_en,
          role_ar,
          company_en,
          company_ar,
          project_name,
          quote_en,
          quote_ar,
          is_published,
          (maxOrder?.max_order ?? 0) + 1,
        )
        .run();

      const created = await db
        .prepare('SELECT * FROM testimonials WHERE id = ?')
        .bind(Number(insertRes.meta?.last_row_id))
        .first();
      return jsonResponse(
        request,
        env,
        { testimonial: created ? mapTestimonialRow(created) : null },
        201,
      );
    }

    const testimonialIdMatch = pathname.match(/^\/api\/admin\/testimonials\/(\d+)$/);
    if (testimonialIdMatch) {
      const id = Number(testimonialIdMatch[1]);
      if (method === 'PUT') {
        const existing = await db
          .prepare('SELECT id FROM testimonials WHERE id = ?')
          .bind(id)
          .first();
        if (!existing) {
          return jsonResponse(request, env, { error: 'Testimonial not found.' }, 404);
        }
        const body = await readJsonBody(request);
        const client_name_en = clampString(body?.client_name_en, 120);
        const client_name_ar = clampString(body?.client_name_ar, 120) || client_name_en;
        const role_en = clampString(body?.role_en, 120);
        const role_ar = clampString(body?.role_ar, 120) || role_en;
        const company_en = clampString(body?.company_en, 120);
        const company_ar = clampString(body?.company_ar, 120) || company_en;
        const project_name = clampString(body?.project_name, 80);
        const quote_en = clampString(body?.quote_en, 1500);
        const quote_ar = clampString(body?.quote_ar, 1500) || quote_en;
        const is_published = body?.is_published === false ? 0 : 1;

        if (!client_name_en || !quote_en) {
          return jsonResponse(
            request,
            env,
            { error: 'Client name and testimonial quote are required.' },
            400,
          );
        }

        await db
          .prepare(
            `UPDATE testimonials SET
              client_name_en = ?, client_name_ar = ?, role_en = ?, role_ar = ?,
              company_en = ?, company_ar = ?, project_name = ?, quote_en = ?, quote_ar = ?,
              is_published = ?
            WHERE id = ?`,
          )
          .bind(
            client_name_en,
            client_name_ar,
            role_en,
            role_ar,
            company_en,
            company_ar,
            project_name,
            quote_en,
            quote_ar,
            is_published,
            id,
          )
          .run();

        const updated = await db
          .prepare('SELECT * FROM testimonials WHERE id = ?')
          .bind(id)
          .first();
        return jsonResponse(request, env, {
          testimonial: updated ? mapTestimonialRow(updated) : null,
        });
      }

      if (method === 'DELETE') {
        const delRes = await db.prepare('DELETE FROM testimonials WHERE id = ?').bind(id).run();
        if ((delRes.meta?.changes ?? 0) === 0) {
          return jsonResponse(request, env, { error: 'Testimonial not found.' }, 404);
        }
        return jsonResponse(request, env, { ok: true });
      }
    }

    // ---- Upload Media to D1 ----
    if (pathname === '/api/admin/upload' && method === 'POST') {
      try {
        const formData = await request.formData();
        const fileEntry = formData.get('image');
        if (!fileEntry || typeof fileEntry === 'string') {
          return jsonResponse(request, env, { error: 'No image file provided.' }, 400);
        }
        const mime = fileEntry.type;
        const extMap: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
        };
        const ext = extMap[mime];
        if (!ext) {
          return jsonResponse(
            request,
            env,
            { error: 'Only JPG, PNG, and WEBP images are allowed.' },
            400,
          );
        }
        if (fileEntry.size > 1500 * 1024) {
          return jsonResponse(
            request,
            env,
            { error: 'Image must be 1.5 MB or smaller for Workers D1 storage.' },
            400,
          );
        }
        const buf = new Uint8Array(await fileEntry.arrayBuffer());
        const filename = `${randomHex(16)}${ext}`;
        await db
          .prepare(
            'INSERT INTO uploaded_media (filename, mime_type, data_base64) VALUES (?, ?, ?)',
          )
          .bind(filename, mime, uint8ArrayToBase64(buf))
          .run();
        return jsonResponse(request, env, { url: `/uploads/${filename}` }, 201);
      } catch {
        return jsonResponse(request, env, { error: 'Upload failed.' }, 400);
      }
    }

    // ---- Settings Update ----
    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const body = await readJsonBody(request);
      const incoming = body?.settings as Record<string, unknown> | undefined;
      if (!incoming || typeof incoming !== 'object') {
        return jsonResponse(request, env, { error: 'Invalid settings payload.' }, 400);
      }

      const currentRow = await db
        .prepare('SELECT value FROM site_settings WHERE key = ?')
        .bind('main')
        .first<{ value: string }>();
      let current: SiteSettings = FALLBACK_SITE_SETTINGS;
      if (currentRow?.value) {
        try {
          current = { ...FALLBACK_SITE_SETTINGS, ...JSON.parse(currentRow.value) };
        } catch {
          current = FALLBACK_SITE_SETTINGS;
        }
      }

      const merged: SiteSettings = {
        ...current,
        company_name: clampString(incoming.company_name, 80) || current.company_name,
        hero_kicker_en: clampString(incoming.hero_kicker_en, 160),
        hero_kicker_ar: clampString(incoming.hero_kicker_ar, 160),
        hero_title_en: clampString(incoming.hero_title_en, 240) || current.hero_title_en,
        hero_title_ar: clampString(incoming.hero_title_ar, 240) || current.hero_title_ar,
        hero_subtitle_en: clampString(incoming.hero_subtitle_en, 600),
        hero_subtitle_ar: clampString(incoming.hero_subtitle_ar, 600),
        hero_cta_en: clampString(incoming.hero_cta_en, 80) || current.hero_cta_en,
        hero_cta_ar: clampString(incoming.hero_cta_ar, 80) || current.hero_cta_ar,
        hero_image: sanitizeImageSrc(incoming.hero_image) || current.hero_image,
        about_title_en: clampString(incoming.about_title_en, 160) || current.about_title_en,
        about_title_ar: clampString(incoming.about_title_ar, 160) || current.about_title_ar,
        about_intro_en: clampString(incoming.about_intro_en, 2000),
        about_intro_ar: clampString(incoming.about_intro_ar, 2000),
        about_mission_en: clampString(incoming.about_mission_en, 2000),
        about_mission_ar: clampString(incoming.about_mission_ar, 2000),
        about_image: sanitizeImageSrc(incoming.about_image) || current.about_image,
        services_title_en:
          clampString(incoming.services_title_en, 160) || current.services_title_en,
        services_title_ar:
          clampString(incoming.services_title_ar, 160) || current.services_title_ar,
        services_subtitle_en: clampString(incoming.services_subtitle_en, 500),
        services_subtitle_ar: clampString(incoming.services_subtitle_ar, 500),
        services: Array.isArray(incoming.services)
          ? incoming.services.slice(0, 8).map((s: Record<string, unknown>, idx: number) => ({
              id: clampString(s?.id, 40) || `service-${idx}`,
              icon: ['globe', 'shopping-bag', 'smartphone', 'cpu', 'layers', 'sparkles'].includes(
                String(s?.icon),
              )
                ? (String(s?.icon) as SiteSettings['services'][number]['icon'])
                : 'globe',
              title_en: clampString(s?.title_en, 120),
              title_ar: clampString(s?.title_ar, 120),
              description_en: clampString(s?.description_en, 500),
              description_ar: clampString(s?.description_ar, 500),
            }))
          : current.services,
        portfolio_title_en:
          clampString(incoming.portfolio_title_en, 160) || current.portfolio_title_en,
        portfolio_title_ar:
          clampString(incoming.portfolio_title_ar, 160) || current.portfolio_title_ar,
        portfolio_subtitle_en: clampString(incoming.portfolio_subtitle_en, 500),
        portfolio_subtitle_ar: clampString(incoming.portfolio_subtitle_ar, 500),
        process_title_en:
          clampString(incoming.process_title_en, 160) || current.process_title_en,
        process_title_ar:
          clampString(incoming.process_title_ar, 160) || current.process_title_ar,
        process_subtitle_en: clampString(incoming.process_subtitle_en, 500),
        process_subtitle_ar: clampString(incoming.process_subtitle_ar, 500),
        process_steps: Array.isArray(incoming.process_steps)
          ? incoming.process_steps
              .slice(0, 6)
              .map((p: Record<string, unknown>, idx: number) => ({
                id: clampString(p?.id, 40) || `step-${idx + 1}`,
                number: clampString(p?.number, 10) || String(idx + 1).padStart(2, '0'),
                title_en: clampString(p?.title_en, 120),
                title_ar: clampString(p?.title_ar, 120),
                description_en: clampString(p?.description_en, 500),
                description_ar: clampString(p?.description_ar, 500),
              }))
          : current.process_steps,
        contact_title_en:
          clampString(incoming.contact_title_en, 160) || current.contact_title_en,
        contact_title_ar:
          clampString(incoming.contact_title_ar, 160) || current.contact_title_ar,
        contact_subtitle_en: clampString(incoming.contact_subtitle_en, 600),
        contact_subtitle_ar: clampString(incoming.contact_subtitle_ar, 600),
        customer_service_cta_en: clampString(incoming.customer_service_cta_en, 400),
        customer_service_cta_ar: clampString(incoming.customer_service_cta_ar, 400),
        contact_email: clampString(incoming.contact_email, 160),
        contact_phone: clampString(incoming.contact_phone, 60),
        location_en: clampString(incoming.location_en, 160),
        location_ar: clampString(incoming.location_ar, 160),
        instagram_url: sanitizeUrl(incoming.instagram_url, false),
        linkedin_url: sanitizeUrl(incoming.linkedin_url, false),
        x_url: sanitizeUrl(incoming.x_url, false),
        github_url: sanitizeUrl(incoming.github_url, false),
      };

      await db
        .prepare(
          'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        )
        .bind('main', JSON.stringify(merged))
        .run();

      return jsonResponse(request, env, { settings: merged });
    }

    // ---- Contacts ----
    if (pathname === '/api/admin/contacts' && method === 'GET') {
      const res = await db
        .prepare('SELECT * FROM contact_requests ORDER BY id DESC LIMIT 200')
        .all();
      return jsonResponse(request, env, { contacts: res.results });
    }

    const contactIdMatch = pathname.match(/^\/api\/admin\/contacts\/(\d+)$/);
    if (contactIdMatch) {
      const id = Number(contactIdMatch[1]);
      if (method === 'PATCH') {
        const body = await readJsonBody(request);
        const status = clampString(body?.status, 20);
        if (!['new', 'reviewed', 'archived'].includes(status)) {
          return jsonResponse(request, env, { error: 'Invalid contact request update.' }, 400);
        }
        const upd = await db
          .prepare('UPDATE contact_requests SET status = ? WHERE id = ?')
          .bind(status, id)
          .run();
        if ((upd.meta?.changes ?? 0) === 0) {
          return jsonResponse(request, env, { error: 'Contact request not found.' }, 404);
        }
        return jsonResponse(request, env, { ok: true });
      }
      if (method === 'DELETE') {
        await db.prepare('DELETE FROM contact_requests WHERE id = ?').bind(id).run();
        return jsonResponse(request, env, { ok: true });
      }
    }

    // ---- Analytics ----
    if (pathname === '/api/admin/analytics' && method === 'GET') {
      const [pv, projV, cs, uv, topRes, dailyRes] = await Promise.all([
        db
          .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'page_view'")
          .first<{ c: number }>(),
        db
          .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'project_view'")
          .first<{ c: number }>(),
        db.prepare('SELECT COUNT(*) as c FROM contact_requests').first<{ c: number }>(),
        db
          .prepare(
            "SELECT COUNT(DISTINCT visitor_hash) as c FROM analytics_events WHERE visitor_hash != ''",
          )
          .first<{ c: number }>(),
        db
          .prepare(
            `SELECT a.target_id, COUNT(*) as views,
              COALESCE(p.title_en, a.target_id) as title_en,
              COALESCE(p.title_ar, a.target_id) as title_ar
            FROM analytics_events a
            LEFT JOIN projects p ON CAST(p.id AS TEXT) = a.target_id OR p.slug = a.target_id
            WHERE a.event_type = 'project_view' AND a.target_id != ''
            GROUP BY a.target_id
            ORDER BY views DESC
            LIMIT 10`,
          )
          .all(),
        db
          .prepare(
            `SELECT substr(created_at, 1, 10) as day, COUNT(*) as views
            FROM analytics_events
            WHERE event_type = 'page_view'
            GROUP BY day
            ORDER BY day DESC
            LIMIT 14`,
          )
          .all<{ day: string; views: number }>(),
      ]);

      return jsonResponse(request, env, {
        totalPageViews: pv?.c ?? 0,
        totalProjectViews: projV?.c ?? 0,
        totalContactSubmissions: cs?.c ?? 0,
        uniqueVisitors: uv?.c ?? 0,
        topProjects: topRes.results,
        dailyViews: [...dailyRes.results].reverse(),
      });
    }

    if (pathname === '/api/admin/analytics' && method === 'DELETE') {
      await db.prepare('DELETE FROM analytics_events').run();
      return jsonResponse(request, env, { ok: true });
    }

    if (pathname === '/api/admin/export-project' && method === 'GET') {
      return jsonResponse(
        request,
        env,
        {
          error:
            'Source ZIP generation is available from the Node.js / local dev server (npm run dev).',
        },
        501,
      );
    }
  }

  if (pathname === '/api/vet/catalog' && method === 'GET') {
    return jsonResponse(request, env, {
      clinics: [
        {
          id: 1,
          name: 'Veridian Zamalek Veterinary Center',
          city: 'Cairo · Zamalek',
          address: '14 Brazil Street, Zamalek, Cairo',
          phone: '+20 2 2735 0190',
          hours: 'Daily 09:00 – 22:00',
          specialties: [
            'Internal Medicine',
            'Preventive Care',
            'Diagnostic Imaging',
            'Feline Wellness',
          ],
          image_url: '/src/assets/images/vet_clinic_suite_1796868764395.jpg',
          is_active: true,
        },
        {
          id: 2,
          name: 'Aurelia New Cairo Specialty Hospital',
          city: 'New Cairo · 5th Settlement',
          address: '42 Lake View Boulevard, New Cairo',
          phone: '+20 2 2618 4410',
          hours: 'Daily 08:00 – 23:00',
          specialties: [
            'Veterinary Surgery',
            'Orthopedics',
            'Dental Care',
            'Emergency Triage',
          ],
          image_url: '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
          is_active: true,
        },
      ],
      services: [
        {
          id: 1,
          title: 'Comprehensive Wellness Exam',
          category: 'Preventive Care',
          description:
            'Full nose-to-tail physical evaluation, cardiovascular auscultation, weight assessment, and tailored nutrition planning.',
          duration_minutes: 30,
          base_fee_egp: 250,
          is_online_available: false,
        },
        {
          id: 2,
          title: 'Online Video Consultation',
          category: 'Telemedicine',
          description:
            'Direct video or clinical triage session with a verified veterinarian for symptom review, nutrition, and follow-up guidance.',
          duration_minutes: 25,
          base_fee_egp: 250,
          is_online_available: true,
        },
      ],
      doctors: [
        {
          id: 1,
          user_id: 1,
          full_name: 'Dr. Nourhan El-Masry, DVM',
          email: '',
          phone: '',
          clinic_id: 1,
          clinic_name: 'Veridian Zamalek Veterinary Center',
          specialty: 'Small Animal Internal Medicine',
          bio: 'Cairo University Faculty of Veterinary Medicine graduate specializing in preventive diagnostics, feline medicine, and chronic wellness management.',
          years_experience: 9,
          consultation_fee_egp: 250,
          online_fee_egp: 250,
          license_number: 'VET-EG-40812',
          certificate_file: '',
          avatar_url: '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg',
          verification_status: 'approved',
          subscription_status: 'active',
          subscription_expires_at: '',
          availability: {
            days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
            slots: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '18:00', '19:00'],
          },
          account_status: 'active',
          created_at: '',
        },
        {
          id: 2,
          user_id: 2,
          full_name: 'Dr. Karim Mansour, DVM',
          email: '',
          phone: '',
          clinic_id: 2,
          clinic_name: 'Aurelia New Cairo Specialty Hospital',
          specialty: 'Veterinary Surgery & Orthopedics',
          bio: 'Senior Egyptian veterinary surgeon focused on minimally invasive soft-tissue procedures, orthopedic care, and surgical recovery protocols.',
          years_experience: 14,
          consultation_fee_egp: 500,
          online_fee_egp: 350,
          license_number: 'VET-EG-29104',
          certificate_file: '',
          avatar_url: '/src/assets/images/egyptian_vet_doctor_2_1796869450820.jpg',
          verification_status: 'approved',
          subscription_status: 'active',
          subscription_expires_at: '',
          availability: {
            days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'],
            slots: ['10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '18:00', '19:00'],
          },
          account_status: 'active',
          created_at: '',
        },
      ],
      settings: {
        monthly_subscription_egp: 500,
        booking_commission_egp: 50,
        allow_new_doctor_registrations: true,
        cancellation_window_hours: 12,
        payment_gateway_configured: false,
      },
    });
  }

  return jsonResponse(request, env, { error: 'Not Found' }, 404);
}
