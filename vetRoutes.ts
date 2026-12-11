import type { Express, NextFunction, Request, Response } from 'express';
import type Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';

export interface VetRouterDeps {
  db: Database.Database;
  uploadsDir: string;
  sessionTtlMs: number;
  verifyAdminSessionToken: (authHeader: string | undefined) => boolean;
  verifyPasswordAgainstScrypt: (
    password: string,
    salt: string,
    storedHash: string,
  ) => boolean;
  verifyEnvPasscode: (candidate: string, envPasscode: string) => boolean;
  getEnvPasscode: () => string;
  hashPassword: (password: string, salt?: string) => { salt: string; hash: string };
  hashToken: (token: string) => string;
  sanitizeImageSrc: (input: unknown) => string;
  clampString: (input: unknown, maxLen: number) => string;
  checkLoginRateLimit: (ip: string) => boolean;
}

interface AuthedSession {
  userId: number;
  role: 'founder' | 'doctor' | 'client';
  fullName: string;
  email: string;
}

interface AuthedRequest extends Request {
  vetAuth?: AuthedSession;
}

const DEFAULT_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Saturday',
];
const DEFAULT_SLOTS = [
  '10:00',
  '11:00',
  '12:00',
  '14:00',
  '15:00',
  '16:00',
  '18:00',
  '19:00',
];

function parseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function registerVetRoutes(app: Express, deps: VetRouterDeps) {
  const {
    db,
    uploadsDir,
    sessionTtlMs,
    verifyAdminSessionToken,
    verifyPasswordAgainstScrypt,
    verifyEnvPasscode,
    getEnvPasscode,
    hashPassword,
    hashToken,
    sanitizeImageSrc,
    clampString,
    checkLoginRateLimit,
  } = deps;

  const PRIVATE_UPLOADS_DIR = path.resolve(process.cwd(), 'private_uploads');
  if (!fs.existsSync(PRIVATE_UPLOADS_DIR)) {
    fs.mkdirSync(PRIVATE_UPLOADS_DIR, { recursive: true });
  }

  // Initialize Veterinary Database Tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS vet_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('founder', 'doctor', 'client')),
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending', 'suspended', 'rejected')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('founder', 'doctor', 'client')),
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_clinics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      hours TEXT NOT NULL DEFAULT '',
      specialties_json TEXT NOT NULL DEFAULT '[]',
      image_url TEXT NOT NULL DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS vet_doctors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES vet_users(id) ON DELETE CASCADE,
      clinic_id INTEGER REFERENCES vet_clinics(id) ON DELETE SET NULL,
      specialty TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      years_experience INTEGER NOT NULL DEFAULT 1,
      consultation_fee_egp INTEGER NOT NULL DEFAULT 250,
      online_fee_egp INTEGER NOT NULL DEFAULT 250,
      license_number TEXT NOT NULL,
      certificate_file TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected', 'suspended')),
      subscription_status TEXT NOT NULL DEFAULT 'inactive' CHECK (subscription_status IN ('inactive', 'active', 'expired')),
      subscription_expires_at TEXT NOT NULL DEFAULT '',
      availability_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 30,
      base_fee_egp INTEGER NOT NULL DEFAULT 250,
      is_online_available INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS vet_pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL REFERENCES vet_users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      breed TEXT NOT NULL DEFAULT '',
      dob_or_age TEXT NOT NULL DEFAULT '',
      gender TEXT NOT NULL DEFAULT '',
      weight_kg REAL NOT NULL DEFAULT 0,
      photo_url TEXT NOT NULL DEFAULT '',
      allergies TEXT NOT NULL DEFAULT 'None reported',
      vaccinations_json TEXT NOT NULL DEFAULT '[]',
      medical_history_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pet_id INTEGER NOT NULL REFERENCES vet_pets(id) ON DELETE CASCADE,
      owner_id INTEGER NOT NULL REFERENCES vet_users(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES vet_doctors(id) ON DELETE CASCADE,
      clinic_id INTEGER REFERENCES vet_clinics(id) ON DELETE SET NULL,
      consultation_type TEXT NOT NULL CHECK (consultation_type IN ('clinic', 'online')),
      service_name TEXT NOT NULL,
      appointment_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rejected')),
      reason TEXT NOT NULL DEFAULT '',
      doctor_notes TEXT NOT NULL DEFAULT '',
      fee_egp INTEGER NOT NULL,
      commission_egp INTEGER NOT NULL,
      doctor_earnings_egp INTEGER NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded', 'completed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_prescriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER REFERENCES vet_appointments(id) ON DELETE SET NULL,
      pet_id INTEGER NOT NULL REFERENCES vet_pets(id) ON DELETE CASCADE,
      doctor_id INTEGER NOT NULL REFERENCES vet_doctors(id) ON DELETE CASCADE,
      owner_id INTEGER NOT NULL REFERENCES vet_users(id) ON DELETE CASCADE,
      diagnosis TEXT NOT NULL,
      medications_json TEXT NOT NULL DEFAULT '[]',
      instructions TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK (type IN ('booking_fee', 'doctor_subscription', 'commission', 'refund')),
      user_id INTEGER,
      doctor_id INTEGER,
      appointment_id INTEGER,
      gross_amount_egp INTEGER NOT NULL DEFAULT 0,
      commission_egp INTEGER NOT NULL DEFAULT 0,
      doctor_net_egp INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'refunded', 'completed')),
      payment_provider TEXT NOT NULL DEFAULT 'not_configured',
      reference_note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'general',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_support_tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_platform_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      monthly_subscription_egp INTEGER NOT NULL DEFAULT 500,
      booking_commission_egp INTEGER NOT NULL DEFAULT 50,
      allow_new_doctor_registrations INTEGER NOT NULL DEFAULT 1,
      cancellation_window_hours INTEGER NOT NULL DEFAULT 12,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS vet_activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_role TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      action TEXT NOT NULL,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  function seedVetCatalogIfEmpty() {
    db.prepare(
      `INSERT OR IGNORE INTO vet_platform_settings (
        id, monthly_subscription_egp, booking_commission_egp,
        allow_new_doctor_registrations, cancellation_window_hours
      ) VALUES (1, 500, 50, 1, 12)`,
    ).run();

    const clinicCount = (
      db.prepare('SELECT COUNT(*) as c FROM vet_clinics').get() as { c: number }
    ).c;

    if (clinicCount === 0) {
      const insertClinic = db.prepare(
        `INSERT INTO vet_clinics (name, city, address, phone, hours, specialties_json, image_url, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      );

      const c1 = insertClinic.run(
        'Veridian Zamalek Veterinary Center',
        'Cairo · Zamalek',
        '14 Brazil Street, Zamalek, Cairo',
        '+20 2 2735 0190',
        'Daily 09:00 – 22:00',
        JSON.stringify([
          'Internal Medicine',
          'Preventive Care',
          'Diagnostic Imaging',
          'Feline Wellness',
        ]),
        '/src/assets/images/vet_clinic_suite_1796868764395.jpg',
      );

      const c2 = insertClinic.run(
        'Aurelia New Cairo Specialty Hospital',
        'New Cairo · 5th Settlement',
        '42 Lake View Boulevard, New Cairo',
        '+20 2 2618 4410',
        'Daily 08:00 – 23:00',
        JSON.stringify([
          'Veterinary Surgery',
          'Orthopedics',
          'Dental Care',
          'Emergency Triage',
        ]),
        '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
      );

      // Seed 2 showcase verified Egyptian doctors without exposing usable static passwords
      // Doctors can register new accounts anytime with their own passwords.
      const insertUser = db.prepare(
        `INSERT INTO vet_users (email, full_name, phone, role, salt, password_hash, account_status)
         VALUES (?, ?, ?, 'doctor', ?, ?, 'active')`,
      );
      const insertDoc = db.prepare(
        `INSERT INTO vet_doctors (
          user_id, clinic_id, specialty, bio, years_experience,
          consultation_fee_egp, online_fee_egp, license_number,
          certificate_file, avatar_url, verification_status,
          subscription_status, subscription_expires_at, availability_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '', ?, 'approved', 'active', ?, ?)`,
      );

      const nextYear = new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString();
      const s1 = crypto.randomBytes(16).toString('hex');
      const h1 = hashPassword(crypto.randomBytes(24).toString('hex'), s1).hash;
      const u1 = insertUser.run(
        'n.elmasry@veridianvet.example',
        'Dr. Nourhan El-Masry, DVM',
        '+20 100 220 4100',
        s1,
        h1,
      );
      insertDoc.run(
        Number(u1.lastInsertRowid),
        Number(c1.lastInsertRowid),
        'Small Animal Internal Medicine',
        'Cairo University Faculty of Veterinary Medicine graduate specializing in preventive diagnostics, feline medicine, and chronic wellness management.',
        9,
        250,
        250,
        'VET-EG-40812',
        '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg',
        nextYear,
        JSON.stringify({ days: DEFAULT_DAYS, slots: DEFAULT_SLOTS }),
      );

      const s2 = crypto.randomBytes(16).toString('hex');
      const h2 = hashPassword(crypto.randomBytes(24).toString('hex'), s2).hash;
      const u2 = insertUser.run(
        'k.mansour@aureliavet.example',
        'Dr. Karim Mansour, DVM',
        '+20 100 540 8820',
        s2,
        h2,
      );
      insertDoc.run(
        Number(u2.lastInsertRowid),
        Number(c2.lastInsertRowid),
        'Veterinary Surgery & Orthopedics',
        'Senior Egyptian veterinary surgeon focused on minimally invasive soft-tissue procedures, orthopedic care, and surgical recovery protocols.',
        14,
        500,
        350,
        'VET-EG-29104',
        '/src/assets/images/egyptian_vet_doctor_2_1796869450820.jpg',
        nextYear,
        JSON.stringify({ days: DEFAULT_DAYS, slots: DEFAULT_SLOTS }),
      );
    } else {
      // Sync existing seeded showcase entries to realistic Egyptian doctors & photography
      db.prepare(
        `UPDATE vet_users
         SET email = 'n.elmasry@veridianvet.example', full_name = 'Dr. Nourhan El-Masry, DVM'
         WHERE email = 's.jenkins@veridianvet.example'`,
      ).run();
      db.prepare(
        `UPDATE vet_users
         SET email = 'k.mansour@aureliavet.example', full_name = 'Dr. Karim Mansour, DVM'
         WHERE email = 't.thorne@aureliavet.example'`,
      ).run();
      db.prepare(
        `UPDATE vet_doctors
         SET avatar_url = '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg'
         WHERE license_number = 'VET-EG-40812'`,
      ).run();
      db.prepare(
        `UPDATE vet_doctors
         SET avatar_url = '/src/assets/images/egyptian_vet_doctor_2_1796869450820.jpg'
         WHERE license_number = 'VET-EG-29104'`,
      ).run();
      db.prepare(
        `UPDATE vet_clinics
         SET image_url = '/src/assets/images/egyptian_vet_hero_1796869453802.jpg'
         WHERE name = 'Aurelia New Cairo Specialty Hospital'`,
      ).run();
    }

    const svcCount = (
      db.prepare('SELECT COUNT(*) as c FROM vet_services').get() as { c: number }
    ).c;
    if (svcCount === 0) {
      const insertSvc = db.prepare(
        `INSERT INTO vet_services (title, category, description, duration_minutes, base_fee_egp, is_online_available)
         VALUES (?, ?, ?, ?, ?, ?)`,
      );
      const services = [
        [
          'Comprehensive Wellness Exam',
          'Preventive Care',
          'Full nose-to-tail physical evaluation, cardiovascular auscultation, weight assessment, and tailored nutrition planning.',
          30,
          250,
          0,
        ],
        [
          'Online Video Consultation',
          'Telemedicine',
          'Direct video or clinical triage session with a verified veterinarian for symptom review, nutrition, and follow-up guidance.',
          25,
          250,
          1,
        ],
        [
          'Immunization & Vaccination Suite',
          'Preventive Care',
          'Core and lifestyle vaccine protocols logged permanently into your pet’s verified digital medical record.',
          25,
          300,
          0,
        ],
        [
          'Specialist Surgical Assessment',
          'Surgery & Orthopedics',
          'Pre-operative orthopedic and soft-tissue diagnostic consultation with personalized recovery planning.',
          45,
          500,
          0,
        ],
        [
          'Dental & Oral Health Care',
          'Dentistry',
          'Periodontal evaluation, oral hygiene guidance, and preventive dental treatment planning.',
          35,
          350,
          0,
        ],
        [
          'Prescription & Chronic Care Review',
          'Internal Medicine',
          'Structured medication management, allergy evaluation, and digital prescription renewal.',
          30,
          250,
          1,
        ],
      ];
      for (const s of services) {
        insertSvc.run(...s);
      }
    }
  }

  seedVetCatalogIfEmpty();

  // Helpers
  function syncExpiredSubscriptions() {
    const nowIso = new Date().toISOString();
    db.prepare(
      `UPDATE vet_doctors
       SET subscription_status = 'expired'
       WHERE subscription_status = 'active'
         AND subscription_expires_at != ''
         AND subscription_expires_at < ?`,
    ).run(nowIso);
  }

  function getPlatformSettings() {
    const row = db
      .prepare('SELECT * FROM vet_platform_settings WHERE id = 1')
      .get() as Record<string, unknown>;
    return {
      monthly_subscription_egp: Number(row?.monthly_subscription_egp ?? 500),
      booking_commission_egp: Number(row?.booking_commission_egp ?? 50),
      allow_new_doctor_registrations: Boolean(row?.allow_new_doctor_registrations ?? 1),
      cancellation_window_hours: Number(row?.cancellation_window_hours ?? 12),
      payment_gateway_configured: Boolean(
        process.env.STRIPE_SECRET_KEY || process.env.PAYMOB_API_KEY,
      ),
    };
  }

  function logActivity(actorRole: string, actorName: string, action: string, details = '') {
    db.prepare(
      'INSERT INTO vet_activity_logs (actor_role, actor_name, action, details) VALUES (?, ?, ?, ?)',
    ).run(actorRole, actorName, action, details);
  }

  function notifyUser(userId: number, title: string, message: string, category = 'general') {
    db.prepare(
      'INSERT INTO vet_notifications (user_id, title, message, category) VALUES (?, ?, ?, ?)',
    ).run(userId, title, message, category);
  }

  function issueVetSession(userId: number, role: 'founder' | 'doctor' | 'client'): string {
    const raw = crypto.randomBytes(32).toString('hex');
    const tHash = hashToken(raw);
    const expiresAt = Date.now() + sessionTtlMs;
    db.prepare('DELETE FROM vet_sessions WHERE expires_at < ?').run(Date.now());
    db.prepare(
      'INSERT INTO vet_sessions (token_hash, user_id, role, expires_at) VALUES (?, ?, ?, ?)',
    ).run(tHash, userId, role, expiresAt);
    return raw;
  }

  function resolveVetSession(authHeader: string | undefined): AuthedSession | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    const raw = authHeader.slice('Bearer '.length).trim();
    if (!raw) return null;

    // Recognize existing NEXAURA owner admin session seamlessly as Founder
    if (verifyAdminSessionToken(authHeader)) {
      return {
        userId: 0,
        role: 'founder',
        fullName: 'Platform Founder',
        email: 'founder@nexaura.vet',
      };
    }

    const tHash = hashToken(raw);
    const sess = db
      .prepare('SELECT user_id, role, expires_at FROM vet_sessions WHERE token_hash = ?')
      .get(tHash) as
      | { user_id: number; role: 'founder' | 'doctor' | 'client'; expires_at: number }
      | undefined;

    if (!sess) return null;
    if (sess.expires_at < Date.now()) {
      db.prepare('DELETE FROM vet_sessions WHERE token_hash = ?').run(tHash);
      return null;
    }

    if (sess.role === 'founder' && sess.user_id === 0) {
      return {
        userId: 0,
        role: 'founder',
        fullName: 'Platform Founder',
        email: 'founder@nexaura.vet',
      };
    }

    const user = db
      .prepare('SELECT id, email, full_name, role, account_status FROM vet_users WHERE id = ?')
      .get(sess.user_id) as
      | {
          id: number;
          email: string;
          full_name: string;
          role: 'founder' | 'doctor' | 'client';
          account_status: string;
        }
      | undefined;

    if (!user || user.account_status === 'suspended' || user.account_status === 'rejected') {
      return null;
    }

    return {
      userId: user.id,
      role: user.role,
      fullName: user.full_name,
      email: user.email,
    };
  }

  function requireVetRole(...allowedRoles: Array<'founder' | 'doctor' | 'client'>) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const auth = resolveVetSession(req.headers.authorization);
      if (!auth) {
        res.status(401).json({ error: 'Authentication required. Please sign in.' });
        return;
      }
      if (!allowedRoles.includes(auth.role)) {
        res.status(403).json({
          error: 'Forbidden. You do not have permission to perform this action.',
        });
        return;
      }
      req.vetAuth = auth;
      next();
    };
  }

  function mapDoctorRow(row: Record<string, unknown>) {
    const avail = parseJson<{ days?: string[]; slots?: string[] }>(row.availability_json, {});
    return {
      id: Number(row.id),
      user_id: Number(row.user_id),
      full_name: String(row.full_name || ''),
      email: String(row.email || ''),
      phone: String(row.phone || ''),
      clinic_id: row.clinic_id ? Number(row.clinic_id) : null,
      clinic_name: String(row.clinic_name || 'Independent Practice'),
      specialty: String(row.specialty || ''),
      bio: String(row.bio || ''),
      years_experience: Number(row.years_experience || 0),
      consultation_fee_egp: Number(row.consultation_fee_egp || 250),
      online_fee_egp: Number(row.online_fee_egp || 250),
      license_number: String(row.license_number || ''),
      certificate_file: String(row.certificate_file || ''),
      avatar_url: String(row.avatar_url || ''),
      verification_status: String(row.verification_status || 'pending'),
      subscription_status: String(row.subscription_status || 'inactive'),
      subscription_expires_at: String(row.subscription_expires_at || ''),
      availability: {
        days: Array.isArray(avail.days) && avail.days.length ? avail.days : DEFAULT_DAYS,
        slots: Array.isArray(avail.slots) && avail.slots.length ? avail.slots : DEFAULT_SLOTS,
      },
      account_status: String(row.account_status || 'active'),
      created_at: String(row.created_at || ''),
    };
  }

  function mapPetRow(row: Record<string, unknown>) {
    return {
      id: Number(row.id),
      owner_id: Number(row.owner_id),
      owner_name: row.owner_name ? String(row.owner_name) : undefined,
      name: String(row.name),
      species: String(row.species),
      breed: String(row.breed || ''),
      dob_or_age: String(row.dob_or_age || ''),
      gender: String(row.gender || ''),
      weight_kg: Number(row.weight_kg || 0),
      photo_url: String(row.photo_url || ''),
      allergies: String(row.allergies || 'None reported'),
      vaccinations: parseJson(row.vaccinations_json, []),
      medical_history: parseJson(row.medical_history_json, []),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
    };
  }

  function mapAppointmentRow(row: Record<string, unknown>) {
    return {
      id: Number(row.id),
      pet_id: Number(row.pet_id),
      pet_name: String(row.pet_name || ''),
      pet_species: String(row.pet_species || ''),
      owner_id: Number(row.owner_id),
      owner_name: String(row.owner_name || ''),
      owner_email: String(row.owner_email || ''),
      doctor_id: Number(row.doctor_id),
      doctor_name: String(row.doctor_name || ''),
      doctor_specialty: String(row.doctor_specialty || ''),
      clinic_id: row.clinic_id ? Number(row.clinic_id) : null,
      clinic_name: String(row.clinic_name || 'Online Consultation'),
      consultation_type: String(row.consultation_type) as 'clinic' | 'online',
      service_name: String(row.service_name || ''),
      appointment_date: String(row.appointment_date || ''),
      time_slot: String(row.time_slot || ''),
      status: String(row.status || 'pending'),
      reason: String(row.reason || ''),
      doctor_notes: String(row.doctor_notes || ''),
      fee_egp: Number(row.fee_egp || 0),
      commission_egp: Number(row.commission_egp || 0),
      doctor_earnings_egp: Number(row.doctor_earnings_egp || 0),
      payment_status: String(row.payment_status || 'pending'),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
    };
  }

  // Multer for sensitive veterinary certificates -> stored in private_uploads/
  const privateCertUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, PRIVATE_UPLOADS_DIR),
      filename: (_req, file, cb) => {
        const extMap: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
          'application/pdf': '.pdf',
        };
        cb(
          null,
          `cert_${crypto.randomBytes(16).toString('hex')}${extMap[file.mimetype] || '.pdf'}`,
        );
      },
    }),
    limits: { fileSize: 8 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (
        ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(
          file.mimetype,
        )
      ) {
        cb(null, true);
      } else {
        cb(new Error('Only PDF, JPG, PNG, or WEBP certificate files are allowed.'));
      }
    },
  });

  // Public vet photo uploads use pure hex filenames matching server.ts /uploads/:filename
  const cleanHexImageUpload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadsDir),
      filename: (_req, file, cb) => {
        const extMap: Record<string, string> = {
          'image/jpeg': '.jpg',
          'image/png': '.png',
          'image/webp': '.webp',
        };
        cb(
          null,
          `${crypto.randomBytes(16).toString('hex')}${extMap[file.mimetype] || '.jpg'}`,
        );
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Only JPG, PNG, and WEBP image files are accepted.'));
      }
    },
  });

  // ---------------- PRIVATE CERTIFICATE FILE ROUTE ----------------

  app.get(
    '/api/vet/files/:filename',
    requireVetRole('founder', 'doctor'),
    (req: AuthedRequest, res) => {
      const filename = path.basename(req.params.filename || '');
      if (!/^cert_[a-f0-9]+\.(jpg|png|webp|pdf)$/.test(filename)) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }

      if (req.vetAuth!.role === 'doctor') {
        const docRow = db
          .prepare('SELECT certificate_file FROM vet_doctors WHERE user_id = ?')
          .get(req.vetAuth!.userId) as { certificate_file: string } | undefined;
        if (!docRow || docRow.certificate_file !== filename) {
          res.status(403).json({ error: 'Access denied to this certificate document.' });
          return;
        }
      }

      const resolved = path.resolve(PRIVATE_UPLOADS_DIR, filename);
      if (!resolved.startsWith(PRIVATE_UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
        res.status(404).json({ error: 'Document not found.' });
        return;
      }
      res.sendFile(resolved);
    },
  );

  // ---------------- PUBLIC CATALOG ROUTES ----------------

  app.get('/api/vet/catalog', (_req, res) => {
    syncExpiredSubscriptions();
    const clinics = db
      .prepare('SELECT * FROM vet_clinics WHERE is_active = 1 ORDER BY id ASC')
      .all() as Array<Record<string, unknown>>;

    const services = db
      .prepare('SELECT * FROM vet_services ORDER BY id ASC')
      .all() as Array<Record<string, unknown>>;

    const doctorRows = db
      .prepare(
        `SELECT d.*, u.full_name, u.email, u.phone, u.account_status, c.name as clinic_name
         FROM vet_doctors d
         JOIN vet_users u ON u.id = d.user_id
         LEFT JOIN vet_clinics c ON c.id = d.clinic_id
         WHERE d.verification_status = 'approved'
           AND d.subscription_status = 'active'
           AND u.account_status = 'active'
         ORDER BY d.id ASC`,
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      clinics: clinics.map((c) => ({
        id: Number(c.id),
        name: String(c.name),
        city: String(c.city),
        address: String(c.address),
        phone: String(c.phone),
        hours: String(c.hours),
        specialties: parseJson<string[]>(c.specialties_json, []),
        image_url: String(c.image_url),
        is_active: Boolean(c.is_active),
      })),
      services: services.map((s) => ({
        id: Number(s.id),
        title: String(s.title),
        category: String(s.category),
        description: String(s.description),
        duration_minutes: Number(s.duration_minutes),
        base_fee_egp: Number(s.base_fee_egp),
        is_online_available: Boolean(s.is_online_available),
      })),
      doctors: doctorRows.map((d) => {
        const mapped = mapDoctorRow(d);
        return {
          ...mapped,
          email: '', // Never expose private email publicly
          phone: '',
          certificate_file: '',
        };
      }),
      settings: getPlatformSettings(),
    });
  });

  app.get('/api/vet/doctors/:id/slots', (req, res) => {
    syncExpiredSubscriptions();
    const doctorId = Number(req.params.id);
    const dateStr = clampString(req.query.date, 20);
    if (!Number.isInteger(doctorId) || doctorId <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      res.status(400).json({ error: 'Valid doctor ID and YYYY-MM-DD date are required.' });
      return;
    }

    const docRow = db
      .prepare(
        `SELECT availability_json, verification_status, subscription_status
         FROM vet_doctors WHERE id = ?`,
      )
      .get(doctorId) as
      | {
          availability_json: string;
          verification_status: string;
          subscription_status: string;
        }
      | undefined;

    if (!docRow || docRow.verification_status !== 'approved' || docRow.subscription_status !== 'active') {
      res.status(404).json({ error: 'Bookable veterinarian not found.' });
      return;
    }

    const avail = parseJson<{ days?: string[]; slots?: string[] }>(docRow.availability_json, {});
    const allowedDays = Array.isArray(avail.days) && avail.days.length ? avail.days : DEFAULT_DAYS;
    const allSlots = Array.isArray(avail.slots) && avail.slots.length ? avail.slots : DEFAULT_SLOTS;

    const dateObj = new Date(`${dateStr}T12:00:00Z`);
    const dayName = dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    });

    if (!allowedDays.includes(dayName)) {
      res.json({ date: dateStr, dayName, slots: [], unavailableDay: true });
      return;
    }

    const bookedRows = db
      .prepare(
        `SELECT time_slot FROM vet_appointments
         WHERE doctor_id = ? AND appointment_date = ?
           AND status IN ('pending', 'confirmed', 'completed')`,
      )
      .all(doctorId, dateStr) as Array<{ time_slot: string }>;

    const bookedSet = new Set(bookedRows.map((r) => r.time_slot));
    res.json({
      date: dateStr,
      dayName,
      unavailableDay: false,
      slots: allSlots.map((slot) => ({
        time: slot,
        available: !bookedSet.has(slot),
      })),
    });
  });

  app.post('/api/vet/support', (req: AuthedRequest, res) => {
    const auth = resolveVetSession(req.headers.authorization);
    const name = clampString(req.body?.name, 120);
    const email = clampString(req.body?.email, 160);
    const subject = clampString(req.body?.subject, 160);
    const message = clampString(req.body?.message, 3000);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please provide your full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (subject.length < 3 || message.length < 10) {
      res.status(400).json({
        error: 'Please enter a subject and a detailed message (at least 10 characters).',
      });
      return;
    }

    const info = db
      .prepare(
        'INSERT INTO vet_support_tickets (user_id, name, email, subject, message) VALUES (?, ?, ?, ?, ?)',
      )
      .run(auth?.userId || null, name, email, subject, message);

    logActivity(auth?.role || 'guest', name, 'Support Ticket Submitted', subject);
    res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
  });

  // ---------------- AUTH ROUTES ----------------

  app.post('/api/vet/auth/register', (req, res) => {
    const roleRaw = clampString(req.body?.role, 20);
    if (roleRaw !== 'client' && roleRaw !== 'doctor') {
      res.status(400).json({ error: 'Registration role must be either client or doctor.' });
      return;
    }

    const email = clampString(req.body?.email, 160).toLowerCase();
    const fullName = clampString(req.body?.full_name, 120);
    const phone = clampString(req.body?.phone, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const existing = db.prepare('SELECT id FROM vet_users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const settings = getPlatformSettings();
    if (roleRaw === 'doctor' && !settings.allow_new_doctor_registrations) {
      res.status(403).json({ error: 'New veterinarian registrations are currently paused.' });
      return;
    }

    const specialty = clampString(req.body?.specialty, 120);
    const licenseNumber = clampString(req.body?.license_number, 80);
    const bio = clampString(req.body?.bio, 1200);
    const yearsExp = Math.max(0, Math.min(60, Number(req.body?.years_experience || 1)));
    const clinicFee = Math.max(100, Math.min(5000, Number(req.body?.consultation_fee_egp || 250)));
    const onlineFee = Math.max(100, Math.min(5000, Number(req.body?.online_fee_egp || clinicFee)));
    const clinicId = req.body?.clinic_id ? Number(req.body.clinic_id) : null;

    if (roleRaw === 'doctor' && (!specialty || !licenseNumber)) {
      res.status(400).json({
        error: 'Medical specialty and veterinary license number are required for doctor registration.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);

    const userId = db.transaction(() => {
      const userInfo = db
        .prepare(
          `INSERT INTO vet_users (email, full_name, phone, role, salt, password_hash, account_status)
           VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        )
        .run(email, fullName, phone, roleRaw, salt, hash);

      const newUserId = Number(userInfo.lastInsertRowid);

      if (roleRaw === 'doctor') {
        db.prepare(
          `INSERT INTO vet_doctors (
            user_id, clinic_id, specialty, bio, years_experience,
            consultation_fee_egp, online_fee_egp, license_number,
            verification_status, subscription_status, availability_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'inactive', ?)`,
        ).run(
          newUserId,
          clinicId,
          specialty,
          bio,
          yearsExp,
          clinicFee,
          onlineFee,
          licenseNumber,
          JSON.stringify({ days: DEFAULT_DAYS, slots: DEFAULT_SLOTS }),
        );

        notifyUser(
          newUserId,
          'Welcome to Veridian Veterinary Platform',
          'Your veterinarian profile has been submitted. Upload your veterinary license certificate and activate your 500 EGP monthly subscription to begin receiving bookings once approved.',
          'verification',
        );
        logActivity('doctor', fullName, 'Doctor Registered', `License: ${licenseNumber}`);
      } else {
        notifyUser(
          newUserId,
          'Welcome to Veridian Veterinary Care',
          'Your Pet Owner account is active. Add your pet profile to manage medical records and book verified veterinary consultations.',
          'account',
        );
        logActivity('client', fullName, 'Pet Owner Registered', email);
      }

      return newUserId;
    })();

    const token = issueVetSession(userId, roleRaw);
    res.status(201).json({
      token,
      user: {
        id: userId,
        email,
        full_name: fullName,
        phone,
        role: roleRaw,
        account_status: 'active',
      },
    });
  });

  app.post('/api/vet/auth/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please try again later.' });
      return;
    }

    const mode = clampString(req.body?.role, 20);
    const email = clampString(req.body?.email, 160).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    // Founder / Super Admin uses the existing Owner password system
    if (mode === 'founder') {
      const envPass = getEnvPasscode();
      if (envPass) {
        if (!verifyEnvPasscode(password, envPass)) {
          res.status(401).json({ error: 'Invalid Founder passcode.' });
          return;
        }
      } else {
        const cred = db
          .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
          .get() as { salt: string; password_hash: string } | undefined;
        if (!cred) {
          res.status(409).json({
            error:
              'Owner password is not configured yet. Claim it in the Owner Dashboard or set ADMIN_PASSCODE in Secrets.',
          });
          return;
        }
        if (!verifyPasswordAgainstScrypt(password, cred.salt, cred.password_hash)) {
          res.status(401).json({ error: 'Invalid Founder password.' });
          return;
        }
      }

      const token = issueVetSession(0, 'founder');
      res.json({
        token,
        user: {
          id: 0,
          email: 'founder@nexaura.vet',
          full_name: 'Platform Founder',
          phone: '',
          role: 'founder',
          account_status: 'active',
        },
      });
      return;
    }

    if (!email) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const userRow = db
      .prepare('SELECT * FROM vet_users WHERE email = ?')
      .get(email) as Record<string, unknown> | undefined;

    if (
      !userRow ||
      !verifyPasswordAgainstScrypt(
        password,
        String(userRow.salt),
        String(userRow.password_hash),
      )
    ) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const accountStatus = String(userRow.account_status);
    if (accountStatus === 'suspended') {
      res.status(403).json({
        error: 'This account has been suspended. Please contact platform support.',
      });
      return;
    }
    if (accountStatus === 'rejected') {
      res.status(403).json({
        error: 'This application was not approved.',
      });
      return;
    }

    const role = String(userRow.role) as 'founder' | 'doctor' | 'client';
    const token = issueVetSession(Number(userRow.id), role);

    res.json({
      token,
      user: {
        id: Number(userRow.id),
        email: String(userRow.email),
        full_name: String(userRow.full_name),
        phone: String(userRow.phone || ''),
        role,
        account_status: accountStatus,
      },
    });
  });

  app.post('/api/vet/auth/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const tHash = hashToken(authHeader.slice('Bearer '.length).trim());
      db.prepare('DELETE FROM vet_sessions WHERE token_hash = ?').run(tHash);
    }
    res.json({ ok: true });
  });

  app.get('/api/vet/auth/me', (req, res) => {
    syncExpiredSubscriptions();
    const auth = resolveVetSession(req.headers.authorization);
    if (!auth) {
      res.json({ authenticated: false, user: null, doctorProfile: null });
      return;
    }

    if (auth.role === 'founder') {
      res.json({
        authenticated: true,
        user: {
          id: 0,
          email: auth.email,
          full_name: auth.fullName,
          phone: '',
          role: 'founder',
          account_status: 'active',
        },
        doctorProfile: null,
      });
      return;
    }

    const userRow = db
      .prepare('SELECT id, email, full_name, phone, role, account_status, created_at FROM vet_users WHERE id = ?')
      .get(auth.userId) as Record<string, unknown> | undefined;

    let doctorProfile = null;
    if (auth.role === 'doctor') {
      const docRow = db
        .prepare(
          `SELECT d.*, u.full_name, u.email, u.phone, u.account_status, c.name as clinic_name
           FROM vet_doctors d
           JOIN vet_users u ON u.id = d.user_id
           LEFT JOIN vet_clinics c ON c.id = d.clinic_id
           WHERE d.user_id = ?`,
        )
        .get(auth.userId) as Record<string, unknown> | undefined;
      if (docRow) doctorProfile = mapDoctorRow(docRow);
    }

    res.json({
      authenticated: true,
      user: userRow,
      doctorProfile,
    });
  });

  // ---------------- SHARED NOTIFICATIONS & UPLOAD ----------------

  app.get(
    '/api/vet/notifications',
    requireVetRole('founder', 'doctor', 'client'),
    (req: AuthedRequest, res) => {
      const rows = db
        .prepare(
          'SELECT * FROM vet_notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
        )
        .all(req.vetAuth!.userId) as Array<Record<string, unknown>>;

      res.json({
        notifications: rows.map((n) => ({
          id: Number(n.id),
          user_id: Number(n.user_id),
          title: String(n.title),
          message: String(n.message),
          category: String(n.category),
          is_read: Boolean(n.is_read),
          created_at: String(n.created_at),
        })),
      });
    },
  );

  app.patch(
    '/api/vet/notifications/read-all',
    requireVetRole('founder', 'doctor', 'client'),
    (req: AuthedRequest, res) => {
      db.prepare('UPDATE vet_notifications SET is_read = 1 WHERE user_id = ?').run(
        req.vetAuth!.userId,
      );
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/vet/upload-photo',
    requireVetRole('founder', 'doctor', 'client'),
    (req, res, next) => {
      cleanHexImageUpload.single('image')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
          return;
        }
        next();
      });
    },
    (req, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'No image file provided.' });
        return;
      }
      res.status(201).json({ url: `/uploads/${req.file.filename}` });
    },
  );

  // ---------------- PET OWNER / CLIENT ROUTES ----------------

  app.get('/api/vet/client/pets', requireVetRole('client'), (req: AuthedRequest, res) => {
    const rows = db
      .prepare('SELECT * FROM vet_pets WHERE owner_id = ? ORDER BY id DESC')
      .all(req.vetAuth!.userId) as Array<Record<string, unknown>>;
    res.json({ pets: rows.map(mapPetRow) });
  });

  app.post('/api/vet/client/pets', requireVetRole('client'), (req: AuthedRequest, res) => {
    const name = clampString(req.body?.name, 80);
    const species = clampString(req.body?.species, 60);
    const breed = clampString(req.body?.breed, 80);
    const dobOrAge = clampString(req.body?.dob_or_age, 60);
    const gender = clampString(req.body?.gender, 30);
    const weightKg = Math.max(0, Math.min(500, Number(req.body?.weight_kg || 0)));
    const photoUrl = sanitizeImageSrc(req.body?.photo_url);
    const allergies = clampString(req.body?.allergies, 400) || 'None reported';

    if (!name || !species) {
      res.status(400).json({ error: 'Pet name and species are required.' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO vet_pets (
          owner_id, name, species, breed, dob_or_age, gender, weight_kg, photo_url, allergies
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        req.vetAuth!.userId,
        name,
        species,
        breed,
        dobOrAge,
        gender,
        weightKg,
        photoUrl,
        allergies,
      );

    const created = db
      .prepare('SELECT * FROM vet_pets WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ pet: mapPetRow(created) });
  });

  app.put('/api/vet/client/pets/:id', requireVetRole('client'), (req: AuthedRequest, res) => {
    const petId = Number(req.params.id);
    const existing = db
      .prepare('SELECT * FROM vet_pets WHERE id = ? AND owner_id = ?')
      .get(petId, req.vetAuth!.userId) as Record<string, unknown> | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Pet profile not found.' });
      return;
    }

    const name = clampString(req.body?.name, 80) || String(existing.name);
    const species = clampString(req.body?.species, 60) || String(existing.species);
    const breed = clampString(req.body?.breed, 80);
    const dobOrAge = clampString(req.body?.dob_or_age, 60);
    const gender = clampString(req.body?.gender, 30);
    const weightKg = Math.max(0, Math.min(500, Number(req.body?.weight_kg ?? existing.weight_kg)));
    const photoUrl = sanitizeImageSrc(req.body?.photo_url) || String(existing.photo_url);
    const allergies = clampString(req.body?.allergies, 400) || 'None reported';

    db.prepare(
      `UPDATE vet_pets SET
        name = ?, species = ?, breed = ?, dob_or_age = ?, gender = ?,
        weight_kg = ?, photo_url = ?, allergies = ?, updated_at = datetime('now')
       WHERE id = ? AND owner_id = ?`,
    ).run(
      name,
      species,
      breed,
      dobOrAge,
      gender,
      weightKg,
      photoUrl,
      allergies,
      petId,
      req.vetAuth!.userId,
    );

    const updated = db
      .prepare('SELECT * FROM vet_pets WHERE id = ?')
      .get(petId) as Record<string, unknown>;
    res.json({ pet: mapPetRow(updated) });
  });

  app.get(
    '/api/vet/client/appointments',
    requireVetRole('client'),
    (req: AuthedRequest, res) => {
      const rows = db
        .prepare(
          `SELECT a.*, p.name as pet_name, p.species as pet_species,
            u.full_name as owner_name, u.email as owner_email,
            du.full_name as doctor_name, d.specialty as doctor_specialty,
            c.name as clinic_name
           FROM vet_appointments a
           JOIN vet_pets p ON p.id = a.pet_id
           JOIN vet_users u ON u.id = a.owner_id
           JOIN vet_doctors d ON d.id = a.doctor_id
           JOIN vet_users du ON du.id = d.user_id
           LEFT JOIN vet_clinics c ON c.id = a.clinic_id
           WHERE a.owner_id = ?
           ORDER BY a.appointment_date DESC, a.time_slot DESC`,
        )
        .all(req.vetAuth!.userId) as Array<Record<string, unknown>>;

      const rxRows = db
        .prepare(
          `SELECT pr.*, p.name as pet_name, du.full_name as doctor_name
           FROM vet_prescriptions pr
           JOIN vet_pets p ON p.id = pr.pet_id
           JOIN vet_doctors d ON d.id = pr.doctor_id
           JOIN vet_users du ON du.id = d.user_id
           WHERE pr.owner_id = ?
           ORDER BY pr.id DESC`,
        )
        .all(req.vetAuth!.userId) as Array<Record<string, unknown>>;

      const txRows = db
        .prepare(
          `SELECT t.*, du.full_name as doctor_name
           FROM vet_transactions t
           LEFT JOIN vet_doctors d ON d.id = t.doctor_id
           LEFT JOIN vet_users du ON du.id = d.user_id
           WHERE t.user_id = ?
           ORDER BY t.id DESC`,
        )
        .all(req.vetAuth!.userId) as Array<Record<string, unknown>>;

      res.json({
        appointments: rows.map(mapAppointmentRow),
        prescriptions: rxRows.map((rx) => ({
          id: Number(rx.id),
          appointment_id: rx.appointment_id ? Number(rx.appointment_id) : null,
          pet_id: Number(rx.pet_id),
          pet_name: String(rx.pet_name),
          doctor_id: Number(rx.doctor_id),
          doctor_name: String(rx.doctor_name),
          owner_id: Number(rx.owner_id),
          diagnosis: String(rx.diagnosis),
          medications: parseJson(rx.medications_json, []),
          instructions: String(rx.instructions || ''),
          created_at: String(rx.created_at),
        })),
        transactions: txRows.map((t) => ({
          id: Number(t.id),
          type: String(t.type),
          user_id: t.user_id ? Number(t.user_id) : null,
          doctor_id: t.doctor_id ? Number(t.doctor_id) : null,
          doctor_name: t.doctor_name ? String(t.doctor_name) : '',
          appointment_id: t.appointment_id ? Number(t.appointment_id) : null,
          gross_amount_egp: Number(t.gross_amount_egp),
          commission_egp: Number(t.commission_egp),
          doctor_net_egp: Number(t.doctor_net_egp),
          status: String(t.status),
          payment_provider: String(t.payment_provider),
          reference_note: String(t.reference_note),
          created_at: String(t.created_at),
        })),
      });
    },
  );

  app.post('/api/vet/appointments', requireVetRole('client'), (req: AuthedRequest, res) => {
    syncExpiredSubscriptions();
    const petId = Number(req.body?.pet_id);
    const doctorId = Number(req.body?.doctor_id);
    const consultationType = req.body?.consultation_type === 'online' ? 'online' : 'clinic';
    const serviceName = clampString(req.body?.service_name, 120) || 'Veterinary Consultation';
    const appointmentDate = clampString(req.body?.appointment_date, 20);
    const timeSlot = clampString(req.body?.time_slot, 10);
    const reason = clampString(req.body?.reason, 1000);

    if (
      !Number.isInteger(petId) ||
      !Number.isInteger(doctorId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate) ||
      !/^\d{2}:\d{2}$/.test(timeSlot)
    ) {
      res.status(400).json({ error: 'Valid pet, veterinarian, date, and time slot are required.' });
      return;
    }

    const pet = db
      .prepare('SELECT id, name, owner_id FROM vet_pets WHERE id = ? AND owner_id = ?')
      .get(petId, req.vetAuth!.userId) as
      | { id: number; name: string; owner_id: number }
      | undefined;

    if (!pet) {
      res.status(404).json({ error: 'Selected pet profile was not found in your account.' });
      return;
    }

    const doc = db
      .prepare(
        `SELECT d.*, u.full_name, u.account_status
         FROM vet_doctors d
         JOIN vet_users u ON u.id = d.user_id
         WHERE d.id = ?`,
      )
      .get(doctorId) as Record<string, unknown> | undefined;

    if (!doc) {
      res.status(404).json({ error: 'Selected veterinarian was not found.' });
      return;
    }
    if (
      String(doc.verification_status) !== 'approved' ||
      String(doc.account_status) !== 'active'
    ) {
      res.status(400).json({ error: 'This veterinarian is not currently verified for bookings.' });
      return;
    }
    if (String(doc.subscription_status) !== 'active') {
      res.status(400).json({
        error:
          'This veterinarian does not currently have an active monthly subscription and cannot accept bookings.',
      });
      return;
    }

    const avail = parseJson<{ days?: string[]; slots?: string[] }>(doc.availability_json, {});
    const allowedDays = Array.isArray(avail.days) && avail.days.length ? avail.days : DEFAULT_DAYS;
    const allowedSlots =
      Array.isArray(avail.slots) && avail.slots.length ? avail.slots : DEFAULT_SLOTS;

    const dateObj = new Date(`${appointmentDate}T12:00:00Z`);
    const dayName = dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    });

    if (!allowedDays.includes(dayName) || !allowedSlots.includes(timeSlot)) {
      res.status(400).json({
        error: 'The selected date or time slot is outside this veterinarian’s schedule.',
      });
      return;
    }

    const settings = getPlatformSettings();
    const feeEgp =
      consultationType === 'online'
        ? Number(doc.online_fee_egp)
        : Number(doc.consultation_fee_egp);
    const commissionEgp = Math.min(feeEgp, settings.booking_commission_egp);
    const doctorEarningsEgp = Math.max(0, feeEgp - commissionEgp);

    const createdId = db.transaction(() => {
      const conflict = db
        .prepare(
          `SELECT id FROM vet_appointments
           WHERE doctor_id = ? AND appointment_date = ? AND time_slot = ?
             AND status IN ('pending', 'confirmed', 'completed')`,
        )
        .get(doctorId, appointmentDate, timeSlot);

      if (conflict) {
        return null;
      }

      const apptInfo = db
        .prepare(
          `INSERT INTO vet_appointments (
            pet_id, owner_id, doctor_id, clinic_id, consultation_type,
            service_name, appointment_date, time_slot, status, reason,
            fee_egp, commission_egp, doctor_earnings_egp, payment_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, 'pending')`,
        )
        .run(
          petId,
          req.vetAuth!.userId,
          doctorId,
          consultationType === 'clinic' && doc.clinic_id ? Number(doc.clinic_id) : null,
          consultationType,
          serviceName,
          appointmentDate,
          timeSlot,
          reason,
          feeEgp,
          commissionEgp,
          doctorEarningsEgp,
        );

      const apptId = Number(apptInfo.lastInsertRowid);

      db.prepare(
        `INSERT INTO vet_transactions (
          type, user_id, doctor_id, appointment_id,
          gross_amount_egp, commission_egp, doctor_net_egp,
          status, payment_provider, reference_note
        ) VALUES ('booking_fee', ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
      ).run(
        req.vetAuth!.userId,
        doctorId,
        apptId,
        feeEgp,
        commissionEgp,
        doctorEarningsEgp,
        settings.payment_gateway_configured ? 'configured_gateway' : 'not_configured',
        `${serviceName} on ${appointmentDate} at ${timeSlot} (Payment settlement pending)`,
      );

      notifyUser(
        Number(doc.user_id),
        'New Appointment Request',
        `${req.vetAuth!.fullName} requested a ${consultationType} appointment for ${pet.name} on ${appointmentDate} at ${timeSlot}.`,
        'appointment',
      );
      notifyUser(
        req.vetAuth!.userId,
        'Appointment Submitted',
        `Your booking for ${pet.name} with ${String(doc.full_name)} on ${appointmentDate} at ${timeSlot} is Pending doctor confirmation.`,
        'appointment',
      );
      logActivity(
        'client',
        req.vetAuth!.fullName,
        'Appointment Booked',
        `Doctor #${doctorId} · ${appointmentDate} ${timeSlot} · ${feeEgp} EGP`,
      );

      return apptId;
    })();

    if (!createdId) {
      res.status(409).json({
        error:
          'This time slot was just reserved. Please select another available time slot.',
      });
      return;
    }

    res.status(201).json({
      appointmentId: createdId,
      paymentGatewayConfigured: settings.payment_gateway_configured,
      feeBreakdown: {
        total_egp: feeEgp,
        commission_egp: commissionEgp,
        doctor_earnings_egp: doctorEarningsEgp,
        payment_status: 'pending',
      },
    });
  });

  app.patch(
    '/api/vet/client/appointments/:id/cancel',
    requireVetRole('client'),
    (req: AuthedRequest, res) => {
      const apptId = Number(req.params.id);
      const appt = db
        .prepare('SELECT * FROM vet_appointments WHERE id = ? AND owner_id = ?')
        .get(apptId, req.vetAuth!.userId) as Record<string, unknown> | undefined;

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }
      if (!['pending', 'confirmed'].includes(String(appt.status))) {
        res.status(400).json({
          error: 'Only pending or confirmed appointments can be cancelled.',
        });
        return;
      }

      const nextPaymentStatus =
        String(appt.payment_status) === 'paid' ? 'refunded' : 'failed';

      db.transaction(() => {
        db.prepare(
          `UPDATE vet_appointments
           SET status = 'cancelled', payment_status = ?, updated_at = datetime('now')
           WHERE id = ?`,
        ).run(nextPaymentStatus, apptId);

        db.prepare(
          `UPDATE vet_transactions
           SET status = ?, reference_note = reference_note || ' [Cancelled by client]'
           WHERE appointment_id = ?`,
        ).run(nextPaymentStatus, apptId);
      })();

      logActivity('client', req.vetAuth!.fullName, 'Appointment Cancelled', `Booking #${apptId}`);
      res.json({ ok: true, payment_status: nextPaymentStatus });
    },
  );

  app.patch(
    '/api/vet/client/appointments/:id/reschedule',
    requireVetRole('client'),
    (req: AuthedRequest, res) => {
      const apptId = Number(req.params.id);
      const newDate = clampString(req.body?.appointment_date, 20);
      const newSlot = clampString(req.body?.time_slot, 10);

      if (!/^\d{4}-\d{2}-\d{2}$/.test(newDate) || !/^\d{2}:\d{2}$/.test(newSlot)) {
        res.status(400).json({ error: 'Valid new date and time slot are required.' });
        return;
      }

      const appt = db
        .prepare('SELECT * FROM vet_appointments WHERE id = ? AND owner_id = ?')
        .get(apptId, req.vetAuth!.userId) as Record<string, unknown> | undefined;

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found.' });
        return;
      }
      if (!['pending', 'confirmed'].includes(String(appt.status))) {
        res.status(400).json({
          error: 'Only pending or confirmed appointments can be rescheduled.',
        });
        return;
      }

      const updated = db.transaction(() => {
        const conflict = db
          .prepare(
            `SELECT id FROM vet_appointments
             WHERE doctor_id = ? AND appointment_date = ? AND time_slot = ?
               AND status IN ('pending', 'confirmed', 'completed') AND id != ?`,
          )
          .get(Number(appt.doctor_id), newDate, newSlot, apptId);
        if (conflict) return false;

        db.prepare(
          `UPDATE vet_appointments
           SET appointment_date = ?, time_slot = ?, status = 'pending', updated_at = datetime('now')
           WHERE id = ?`,
        ).run(newDate, newSlot, apptId);
        return true;
      })();

      if (!updated) {
        res.status(409).json({
          error: 'Selected time slot is already occupied. Choose a different time.',
        });
        return;
      }

      logActivity(
        'client',
        req.vetAuth!.fullName,
        'Appointment Rescheduled',
        `Booking #${apptId} -> ${newDate} ${newSlot}`,
      );
      res.json({ ok: true });
    },
  );

  // ---------------- VETERINARIAN / DOCTOR ROUTES ----------------

  app.get('/api/vet/doctor/dashboard', requireVetRole('doctor'), (req: AuthedRequest, res) => {
    syncExpiredSubscriptions();
    const docRow = db
      .prepare(
        `SELECT d.*, u.full_name, u.email, u.phone, u.account_status, c.name as clinic_name
         FROM vet_doctors d
         JOIN vet_users u ON u.id = d.user_id
         LEFT JOIN vet_clinics c ON c.id = d.clinic_id
         WHERE d.user_id = ?`,
      )
      .get(req.vetAuth!.userId) as Record<string, unknown> | undefined;

    if (!docRow) {
      res.status(404).json({ error: 'Doctor profile not found.' });
      return;
    }

    const doctor = mapDoctorRow(docRow);

    const appts = db
      .prepare(
        `SELECT a.*, p.name as pet_name, p.species as pet_species,
          u.full_name as owner_name, u.email as owner_email,
          du.full_name as doctor_name, d.specialty as doctor_specialty,
          c.name as clinic_name
         FROM vet_appointments a
         JOIN vet_pets p ON p.id = a.pet_id
         JOIN vet_users u ON u.id = a.owner_id
         JOIN vet_doctors d ON d.id = a.doctor_id
         JOIN vet_users du ON du.id = d.user_id
         LEFT JOIN vet_clinics c ON c.id = a.clinic_id
         WHERE a.doctor_id = ?
         ORDER BY a.appointment_date DESC, a.time_slot DESC`,
      )
      .all(doctor.id) as Array<Record<string, unknown>>;

    const patientPets = db
      .prepare(
        `SELECT DISTINCT p.*, u.full_name as owner_name
         FROM vet_pets p
         JOIN vet_appointments a ON a.pet_id = p.id
         JOIN vet_users u ON u.id = p.owner_id
         WHERE a.doctor_id = ?
         ORDER BY p.id DESC`,
      )
      .all(doctor.id) as Array<Record<string, unknown>>;

    const prescriptions = db
      .prepare(
        `SELECT pr.*, p.name as pet_name, du.full_name as doctor_name
         FROM vet_prescriptions pr
         JOIN vet_pets p ON p.id = pr.pet_id
         JOIN vet_doctors d ON d.id = pr.doctor_id
         JOIN vet_users du ON du.id = d.user_id
         WHERE pr.doctor_id = ?
         ORDER BY pr.id DESC`,
      )
      .all(doctor.id) as Array<Record<string, unknown>>;

    const transactions = db
      .prepare('SELECT * FROM vet_transactions WHERE doctor_id = ? ORDER BY id DESC')
      .all(doctor.id) as Array<Record<string, unknown>>;

    const completedAppts = appts.filter((a) => String(a.status) === 'completed');
    const totalEarningsEgp = completedAppts.reduce(
      (sum, a) => sum + Number(a.doctor_earnings_egp || 0),
      0,
    );
    const totalCommissionPaidEgp = completedAppts.reduce(
      (sum, a) => sum + Number(a.commission_egp || 0),
      0,
    );

    res.json({
      doctor,
      settings: getPlatformSettings(),
      appointments: appts.map(mapAppointmentRow),
      patients: patientPets.map(mapPetRow),
      prescriptions: prescriptions.map((rx) => ({
        id: Number(rx.id),
        appointment_id: rx.appointment_id ? Number(rx.appointment_id) : null,
        pet_id: Number(rx.pet_id),
        pet_name: String(rx.pet_name),
        doctor_id: Number(rx.doctor_id),
        doctor_name: String(rx.doctor_name),
        owner_id: Number(rx.owner_id),
        diagnosis: String(rx.diagnosis),
        medications: parseJson(rx.medications_json, []),
        instructions: String(rx.instructions || ''),
        created_at: String(rx.created_at),
      })),
      transactions: transactions.map((t) => ({
        id: Number(t.id),
        type: String(t.type),
        user_id: t.user_id ? Number(t.user_id) : null,
        doctor_id: t.doctor_id ? Number(t.doctor_id) : null,
        appointment_id: t.appointment_id ? Number(t.appointment_id) : null,
        gross_amount_egp: Number(t.gross_amount_egp),
        commission_egp: Number(t.commission_egp),
        doctor_net_egp: Number(t.doctor_net_egp),
        status: String(t.status),
        payment_provider: String(t.payment_provider),
        reference_note: String(t.reference_note),
        created_at: String(t.created_at),
      })),
      metrics: {
        totalEarningsEgp,
        totalCommissionPaidEgp,
        completedCount: completedAppts.length,
        pendingCount: appts.filter((a) => String(a.status) === 'pending').length,
      },
    });
  });

  app.put('/api/vet/doctor/profile', requireVetRole('doctor'), (req: AuthedRequest, res) => {
    const fullName = clampString(req.body?.full_name, 120);
    const phone = clampString(req.body?.phone, 40);
    const specialty = clampString(req.body?.specialty, 120);
    const bio = clampString(req.body?.bio, 1200);
    const yearsExp = Math.max(0, Math.min(60, Number(req.body?.years_experience || 0)));
    const clinicFee = Math.max(100, Math.min(5000, Number(req.body?.consultation_fee_egp || 250)));
    const onlineFee = Math.max(100, Math.min(5000, Number(req.body?.online_fee_egp || 250)));
    const clinicId = req.body?.clinic_id ? Number(req.body.clinic_id) : null;
    const avatarUrl = sanitizeImageSrc(req.body?.avatar_url);

    const days = Array.isArray(req.body?.days)
      ? req.body.days.filter((d: unknown) => typeof d === 'string').slice(0, 7)
      : DEFAULT_DAYS;
    const slots = Array.isArray(req.body?.slots)
      ? req.body.slots
          .filter((s: unknown) => typeof s === 'string' && /^\d{2}:\d{2}$/.test(s))
          .slice(0, 24)
      : DEFAULT_SLOTS;

    db.transaction(() => {
      if (fullName) {
        db.prepare('UPDATE vet_users SET full_name = ?, phone = ? WHERE id = ?').run(
          fullName,
          phone,
          req.vetAuth!.userId,
        );
      }
      db.prepare(
        `UPDATE vet_doctors SET
          clinic_id = ?, specialty = COALESCE(NULLIF(?, ''), specialty),
          bio = ?, years_experience = ?, consultation_fee_egp = ?,
          online_fee_egp = ?, avatar_url = COALESCE(NULLIF(?, ''), avatar_url),
          availability_json = ?
         WHERE user_id = ?`,
      ).run(
        clinicId,
        specialty,
        bio,
        yearsExp,
        clinicFee,
        onlineFee,
        avatarUrl,
        JSON.stringify({ days, slots }),
        req.vetAuth!.userId,
      );
    })();

    res.json({ ok: true });
  });

  app.post(
    '/api/vet/doctor/certificate',
    requireVetRole('doctor'),
    (req, res, next) => {
      privateCertUpload.single('certificate')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
          return;
        }
        next();
      });
    },
    (req: AuthedRequest, res) => {
      if (!req.file) {
        res.status(400).json({ error: 'Please select a certificate file (PDF, JPG, PNG, or WEBP).' });
        return;
      }
      db.prepare('UPDATE vet_doctors SET certificate_file = ? WHERE user_id = ?').run(
        req.file.filename,
        req.vetAuth!.userId,
      );
      logActivity(
        'doctor',
        req.vetAuth!.fullName,
        'Uploaded Veterinary Certificate',
        req.file.filename,
      );
      res.status(201).json({ filename: req.file.filename });
    },
  );

  app.post(
    '/api/vet/doctor/subscription/request',
    requireVetRole('doctor'),
    (req: AuthedRequest, res) => {
      const doc = db
        .prepare('SELECT id FROM vet_doctors WHERE user_id = ?')
        .get(req.vetAuth!.userId) as { id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Doctor profile not found.' });
        return;
      }

      const settings = getPlatformSettings();
      const info = db
        .prepare(
          `INSERT INTO vet_transactions (
            type, user_id, doctor_id, gross_amount_egp,
            commission_egp, doctor_net_egp, status, payment_provider, reference_note
          ) VALUES ('doctor_subscription', ?, ?, ?, ?, 0, 'pending', ?, ?)`,
        )
        .run(
          req.vetAuth!.userId,
          doc.id,
          settings.monthly_subscription_egp,
          settings.monthly_subscription_egp,
          settings.payment_gateway_configured ? 'configured_gateway' : 'not_configured',
          `Monthly Veterinarian Subscription (${settings.monthly_subscription_egp} EGP) — Awaiting payment settlement`,
        );

      logActivity(
        'doctor',
        req.vetAuth!.fullName,
        'Subscription Invoice Requested',
        `${settings.monthly_subscription_egp} EGP (Pending Settlement)`,
      );

      res.status(201).json({
        transactionId: Number(info.lastInsertRowid),
        amount_egp: settings.monthly_subscription_egp,
        status: 'pending',
        paymentGatewayConfigured: settings.payment_gateway_configured,
      });
    },
  );

  app.patch(
    '/api/vet/doctor/appointments/:id',
    requireVetRole('doctor'),
    (req: AuthedRequest, res) => {
      const apptId = Number(req.params.id);
      const nextStatus = clampString(req.body?.status, 20);
      const doctorNotes = clampString(req.body?.doctor_notes, 2000);

      if (!['confirmed', 'completed', 'rejected', 'cancelled'].includes(nextStatus)) {
        res.status(400).json({ error: 'Invalid appointment status transition.' });
        return;
      }

      const doc = db
        .prepare('SELECT id, verification_status, subscription_status FROM vet_doctors WHERE user_id = ?')
        .get(req.vetAuth!.userId) as
        | { id: number; verification_status: string; subscription_status: string }
        | undefined;

      if (!doc) {
        res.status(404).json({ error: 'Doctor profile not found.' });
        return;
      }

      const appt = db
        .prepare('SELECT * FROM vet_appointments WHERE id = ? AND doctor_id = ?')
        .get(apptId, doc.id) as Record<string, unknown> | undefined;

      if (!appt) {
        res.status(404).json({ error: 'Appointment not found in your schedule.' });
        return;
      }

      db.transaction(() => {
        const paymentStatus =
          nextStatus === 'completed'
            ? 'completed'
            : nextStatus === 'rejected' || nextStatus === 'cancelled'
              ? String(appt.payment_status) === 'paid'
                ? 'refunded'
                : 'failed'
              : String(appt.payment_status);

        db.prepare(
          `UPDATE vet_appointments
           SET status = ?, doctor_notes = COALESCE(NULLIF(?, ''), doctor_notes),
               payment_status = ?, updated_at = datetime('now')
           WHERE id = ?`,
        ).run(nextStatus, doctorNotes, paymentStatus, apptId);

        db.prepare('UPDATE vet_transactions SET status = ? WHERE appointment_id = ?').run(
          paymentStatus,
          apptId,
        );

        notifyUser(
          Number(appt.owner_id),
          `Appointment ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
          `Your appointment #${apptId} on ${String(appt.appointment_date)} at ${String(appt.time_slot)} is now ${nextStatus}.`,
          'appointment',
        );
      })();

      logActivity(
        'doctor',
        req.vetAuth!.fullName,
        `Appointment ${nextStatus}`,
        `Booking #${apptId}`,
      );
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/vet/doctor/pets/:petId/records',
    requireVetRole('doctor'),
    (req: AuthedRequest, res) => {
      const petId = Number(req.params.petId);
      const doc = db
        .prepare('SELECT id FROM vet_doctors WHERE user_id = ?')
        .get(req.vetAuth!.userId) as { id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Doctor profile not found.' });
        return;
      }

      const assigned = db
        .prepare('SELECT id FROM vet_appointments WHERE doctor_id = ? AND pet_id = ? LIMIT 1')
        .get(doc.id, petId);
      if (!assigned) {
        res.status(403).json({
          error: 'You can only update medical records for patients with an appointment in your practice.',
        });
        return;
      }

      const pet = db
        .prepare('SELECT * FROM vet_pets WHERE id = ?')
        .get(petId) as Record<string, unknown> | undefined;
      if (!pet) {
        res.status(404).json({ error: 'Pet record not found.' });
        return;
      }

      const recordType = req.body?.record_type === 'vaccination' ? 'vaccination' : 'history';
      if (recordType === 'vaccination') {
        const vaccine = clampString(req.body?.vaccine, 120);
        const date = clampString(req.body?.date, 20) || new Date().toISOString().slice(0, 10);
        const nextDue = clampString(req.body?.next_due, 20);
        const notes = clampString(req.body?.notes, 500);
        if (!vaccine) {
          res.status(400).json({ error: 'Vaccine name is required.' });
          return;
        }
        const current = parseJson<Array<Record<string, string>>>(pet.vaccinations_json, []);
        current.unshift({ vaccine, date, next_due: nextDue, notes });
        db.prepare(
          `UPDATE vet_pets SET vaccinations_json = ?, updated_at = datetime('now') WHERE id = ?`,
        ).run(JSON.stringify(current), petId);
      } else {
        const title = clampString(req.body?.title, 140);
        const notes = clampString(req.body?.notes, 1500);
        const date = clampString(req.body?.date, 20) || new Date().toISOString().slice(0, 10);
        if (!title || !notes) {
          res.status(400).json({ error: 'Medical record title and notes are required.' });
          return;
        }
        const current = parseJson<Array<Record<string, string>>>(pet.medical_history_json, []);
        current.unshift({
          date,
          title,
          doctor_name: req.vetAuth!.fullName,
          notes,
        });
        db.prepare(
          `UPDATE vet_pets SET medical_history_json = ?, updated_at = datetime('now') WHERE id = ?`,
        ).run(JSON.stringify(current), petId);
      }

      notifyUser(
        Number(pet.owner_id),
        'Pet Medical Record Updated',
        `${req.vetAuth!.fullName} added a new clinical entry for ${String(pet.name)}.`,
        'medical',
      );
      res.status(201).json({ ok: true });
    },
  );

  app.post(
    '/api/vet/doctor/prescriptions',
    requireVetRole('doctor'),
    (req: AuthedRequest, res) => {
      const petId = Number(req.body?.pet_id);
      const appointmentId = req.body?.appointment_id ? Number(req.body.appointment_id) : null;
      const diagnosis = clampString(req.body?.diagnosis, 300);
      const instructions = clampString(req.body?.instructions, 1500);
      const rawMeds: unknown[] = Array.isArray(req.body?.medications)
        ? req.body.medications
        : [];

      const medications = rawMeds
        .map((m) => {
          const item = (m || {}) as Record<string, unknown>;
          return {
            name: clampString(item.name, 100),
            dosage: clampString(item.dosage, 80),
            frequency: clampString(item.frequency, 80),
            duration: clampString(item.duration, 80),
          };
        })
        .filter((m) => m.name);

      if (!diagnosis || medications.length === 0) {
        res.status(400).json({
          error: 'Diagnosis and at least one medication entry are required.',
        });
        return;
      }

      const doc = db
        .prepare('SELECT id FROM vet_doctors WHERE user_id = ?')
        .get(req.vetAuth!.userId) as { id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Doctor profile not found.' });
        return;
      }

      const assigned = db
        .prepare('SELECT id FROM vet_appointments WHERE doctor_id = ? AND pet_id = ? LIMIT 1')
        .get(doc.id, petId);
      if (!assigned) {
        res.status(403).json({ error: 'Pet is not assigned to your practice.' });
        return;
      }

      const pet = db
        .prepare('SELECT id, owner_id, name FROM vet_pets WHERE id = ?')
        .get(petId) as { id: number; owner_id: number; name: string } | undefined;
      if (!pet) {
        res.status(404).json({ error: 'Pet not found.' });
        return;
      }

      const info = db
        .prepare(
          `INSERT INTO vet_prescriptions (
            appointment_id, pet_id, doctor_id, owner_id, diagnosis, medications_json, instructions
          ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          appointmentId,
          petId,
          doc.id,
          pet.owner_id,
          diagnosis,
          JSON.stringify(medications),
          instructions,
        );

      notifyUser(
        pet.owner_id,
        'New Digital Prescription Issued',
        `${req.vetAuth!.fullName} issued a prescription for ${pet.name}: ${diagnosis}.`,
        'prescription',
      );
      logActivity(
        'doctor',
        req.vetAuth!.fullName,
        'Prescription Issued',
        `Pet #${petId} — ${diagnosis}`,
      );

      res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
    },
  );

  // ---------------- FOUNDER / SUPER ADMIN ROUTES ----------------

  app.get('/api/vet/founder/overview', requireVetRole('founder'), (_req, res) => {
    syncExpiredSubscriptions();
    const totalUsers = (
      db.prepare('SELECT COUNT(*) as c FROM vet_users').get() as { c: number }
    ).c;
    const totalClients = (
      db.prepare("SELECT COUNT(*) as c FROM vet_users WHERE role = 'client'").get() as { c: number }
    ).c;
    const totalVerifiedDoctors = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM vet_doctors WHERE verification_status = 'approved'",
        )
        .get() as { c: number }
    ).c;
    const pendingDoctorApplications = (
      db
        .prepare(
          "SELECT COUNT(*) as c FROM vet_doctors WHERE verification_status = 'pending'",
        )
        .get() as { c: number }
    ).c;
    const totalAppointments = (
      db.prepare('SELECT COUNT(*) as c FROM vet_appointments').get() as { c: number }
    ).c;
    const completedAppointments = (
      db
        .prepare("SELECT COUNT(*) as c FROM vet_appointments WHERE status = 'completed'")
        .get() as { c: number }
    ).c;

    const bookingRevRow = db
      .prepare(
        `SELECT COALESCE(SUM(gross_amount_egp), 0) as gross,
                COALESCE(SUM(commission_egp), 0) as comm
         FROM vet_transactions
         WHERE type = 'booking_fee' AND status IN ('paid', 'completed')`,
      )
      .get() as { gross: number; comm: number };

    const subRevRow = db
      .prepare(
        `SELECT COALESCE(SUM(gross_amount_egp), 0) as subs
         FROM vet_transactions
         WHERE type = 'doctor_subscription' AND status IN ('paid', 'completed')`,
      )
      .get() as { subs: number };

    const activeSubscriptions = (
      db
        .prepare("SELECT COUNT(*) as c FROM vet_doctors WHERE subscription_status = 'active'")
        .get() as { c: number }
    ).c;
    const expiredSubscriptions = (
      db
        .prepare("SELECT COUNT(*) as c FROM vet_doctors WHERE subscription_status != 'active'")
        .get() as { c: number }
    ).c;

    const appointmentsByStatus = db
      .prepare('SELECT status, COUNT(*) as count FROM vet_appointments GROUP BY status')
      .all() as Array<{ status: string; count: number }>;

    const recentActivities = db
      .prepare('SELECT * FROM vet_activity_logs ORDER BY id DESC LIMIT 20')
      .all() as Array<Record<string, unknown>>;

    const doctors = db
      .prepare(
        `SELECT d.*, u.full_name, u.email, u.phone, u.account_status, c.name as clinic_name
         FROM vet_doctors d
         JOIN vet_users u ON u.id = d.user_id
         LEFT JOIN vet_clinics c ON c.id = d.clinic_id
         ORDER BY d.id DESC`,
      )
      .all() as Array<Record<string, unknown>>;

    const clients = db
      .prepare(
        `SELECT u.id, u.email, u.full_name, u.phone, u.account_status, u.created_at,
          (SELECT COUNT(*) FROM vet_pets p WHERE p.owner_id = u.id) as pet_count,
          (SELECT COUNT(*) FROM vet_appointments a WHERE a.owner_id = u.id) as appointment_count
         FROM vet_users u
         WHERE u.role = 'client'
         ORDER BY u.id DESC`,
      )
      .all();

    const appointments = db
      .prepare(
        `SELECT a.*, p.name as pet_name, p.species as pet_species,
          u.full_name as owner_name, u.email as owner_email,
          du.full_name as doctor_name, d.specialty as doctor_specialty,
          c.name as clinic_name
         FROM vet_appointments a
         JOIN vet_pets p ON p.id = a.pet_id
         JOIN vet_users u ON u.id = a.owner_id
         JOIN vet_doctors d ON d.id = a.doctor_id
         JOIN vet_users du ON du.id = d.user_id
         LEFT JOIN vet_clinics c ON c.id = a.clinic_id
         ORDER BY a.id DESC LIMIT 100`,
      )
      .all() as Array<Record<string, unknown>>;

    const transactions = db
      .prepare(
        `SELECT t.*, u.full_name as user_name, du.full_name as doctor_name
         FROM vet_transactions t
         LEFT JOIN vet_users u ON u.id = t.user_id
         LEFT JOIN vet_doctors d ON d.id = t.doctor_id
         LEFT JOIN vet_users du ON du.id = d.user_id
         ORDER BY t.id DESC LIMIT 150`,
      )
      .all() as Array<Record<string, unknown>>;

    const tickets = db
      .prepare('SELECT * FROM vet_support_tickets ORDER BY id DESC LIMIT 100')
      .all();

    res.json({
      overview: {
        totalUsers,
        totalClients,
        totalVerifiedDoctors,
        pendingDoctorApplications,
        totalAppointments,
        completedAppointments,
        monthlyRevenueEgp: Number(bookingRevRow.gross) + Number(subRevRow.subs),
        platformCommissionsEgp: Number(bookingRevRow.comm) + Number(subRevRow.subs),
        activeSubscriptions,
        expiredSubscriptions,
        appointmentsByStatus,
        revenueBreakdown: [
          { label: 'Booking Commissions (50 EGP/visit)', amount_egp: Number(bookingRevRow.comm) },
          { label: 'Doctor Subscriptions (500 EGP/mo)', amount_egp: Number(subRevRow.subs) },
          {
            label: 'Gross Client Booking Volume',
            amount_egp: Number(bookingRevRow.gross),
          },
        ],
        recentActivities: recentActivities.map((a) => ({
          id: Number(a.id),
          actor_role: String(a.actor_role),
          actor_name: String(a.actor_name),
          action: String(a.action),
          details: String(a.details),
          created_at: String(a.created_at),
        })),
      },
      doctors: doctors.map(mapDoctorRow),
      clients,
      appointments: appointments.map(mapAppointmentRow),
      transactions: transactions.map((t) => ({
        id: Number(t.id),
        type: String(t.type),
        user_id: t.user_id ? Number(t.user_id) : null,
        user_name: t.user_name ? String(t.user_name) : '',
        doctor_id: t.doctor_id ? Number(t.doctor_id) : null,
        doctor_name: t.doctor_name ? String(t.doctor_name) : '',
        appointment_id: t.appointment_id ? Number(t.appointment_id) : null,
        gross_amount_egp: Number(t.gross_amount_egp),
        commission_egp: Number(t.commission_egp),
        doctor_net_egp: Number(t.doctor_net_egp),
        status: String(t.status),
        payment_provider: String(t.payment_provider),
        reference_note: String(t.reference_note),
        created_at: String(t.created_at),
      })),
      tickets,
      settings: getPlatformSettings(),
    });
  });

  app.patch(
    '/api/vet/founder/doctors/:id/status',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const doctorId = Number(req.params.id);
      const verificationStatus = clampString(req.body?.verification_status, 20);
      if (!['approved', 'rejected', 'suspended', 'pending'].includes(verificationStatus)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }

      const doc = db
        .prepare('SELECT user_id FROM vet_doctors WHERE id = ?')
        .get(doctorId) as { user_id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Veterinarian not found.' });
        return;
      }

      const accountStatus =
        verificationStatus === 'suspended'
          ? 'suspended'
          : verificationStatus === 'rejected'
            ? 'rejected'
            : 'active';

      db.transaction(() => {
        db.prepare('UPDATE vet_doctors SET verification_status = ? WHERE id = ?').run(
          verificationStatus,
          doctorId,
        );
        db.prepare('UPDATE vet_users SET account_status = ? WHERE id = ?').run(
          accountStatus,
          doc.user_id,
        );
        notifyUser(
          doc.user_id,
          `Verification Status: ${verificationStatus.toUpperCase()}`,
          `Your veterinary credential review status has been updated to ${verificationStatus}.`,
          'verification',
        );
      })();

      logActivity(
        'founder',
        req.vetAuth!.fullName,
        `Doctor ${verificationStatus}`,
        `Doctor #${doctorId}`,
      );
      res.json({ ok: true });
    },
  );

  app.post(
    '/api/vet/founder/subscriptions/:doctorId/activate',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const doctorId = Number(req.params.doctorId);
      const doc = db
        .prepare('SELECT user_id FROM vet_doctors WHERE id = ?')
        .get(doctorId) as { user_id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Veterinarian not found.' });
        return;
      }

      const settings = getPlatformSettings();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString();

      db.transaction(() => {
        db.prepare(
          `UPDATE vet_doctors
           SET subscription_status = 'active', subscription_expires_at = ?
           WHERE id = ?`,
        ).run(expiresAt, doctorId);

        const pendingSub = db
          .prepare(
            `SELECT id FROM vet_transactions
             WHERE doctor_id = ? AND type = 'doctor_subscription' AND status = 'pending'
             ORDER BY id DESC LIMIT 1`,
          )
          .get(doctorId) as { id: number } | undefined;

        if (pendingSub) {
          db.prepare(
            `UPDATE vet_transactions
             SET status = 'paid', payment_provider = 'manual_settlement',
                 reference_note = reference_note || ' [Verified by Founder]'
             WHERE id = ?`,
          ).run(pendingSub.id);
        } else {
          db.prepare(
            `INSERT INTO vet_transactions (
              type, user_id, doctor_id, gross_amount_egp,
              commission_egp, doctor_net_egp, status, payment_provider, reference_note
            ) VALUES ('doctor_subscription', ?, ?, ?, ?, 0, 'paid', 'manual_settlement', ?)`,
          ).run(
            doc.user_id,
            doctorId,
            settings.monthly_subscription_egp,
            settings.monthly_subscription_egp,
            `30-Day Subscription Settlement (${settings.monthly_subscription_egp} EGP)`,
          );
        }

        notifyUser(
          doc.user_id,
          'Monthly Subscription Activated',
          `Your ${settings.monthly_subscription_egp} EGP monthly veterinarian subscription is now active through ${expiresAt.slice(0, 10)}.`,
          'billing',
        );
      })();

      logActivity(
        'founder',
        req.vetAuth!.fullName,
        'Doctor Subscription Activated',
        `Doctor #${doctorId} · ${settings.monthly_subscription_egp} EGP`,
      );
      res.json({ ok: true, subscription_expires_at: expiresAt });
    },
  );

  app.post(
    '/api/vet/founder/subscriptions/:doctorId/expire',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const doctorId = Number(req.params.doctorId);
      const doc = db
        .prepare('SELECT user_id FROM vet_doctors WHERE id = ?')
        .get(doctorId) as { user_id: number } | undefined;
      if (!doc) {
        res.status(404).json({ error: 'Veterinarian not found.' });
        return;
      }

      db.prepare(
        `UPDATE vet_doctors SET subscription_status = 'expired' WHERE id = ?`,
      ).run(doctorId);

      notifyUser(
        doc.user_id,
        'Subscription Expired',
        'Your monthly veterinarian subscription has expired. Renew your 500 EGP subscription to restore public booking privileges.',
        'billing',
      );
      logActivity('founder', req.vetAuth!.fullName, 'Subscription Expired', `Doctor #${doctorId}`);
      res.json({ ok: true });
    },
  );

  app.patch(
    '/api/vet/founder/clients/:id/status',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const clientId = Number(req.params.id);
      const status = clampString(req.body?.account_status, 20);
      if (!['active', 'suspended'].includes(status)) {
        res.status(400).json({ error: 'Invalid account status.' });
        return;
      }
      db.prepare(
        "UPDATE vet_users SET account_status = ? WHERE id = ? AND role = 'client'",
      ).run(status, clientId);
      logActivity(
        'founder',
        req.vetAuth!.fullName,
        `Client ${status}`,
        `Client #${clientId}`,
      );
      res.json({ ok: true });
    },
  );

  app.patch(
    '/api/vet/founder/transactions/:id',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const txId = Number(req.params.id);
      const status = clampString(req.body?.status, 20);
      if (!['pending', 'paid', 'failed', 'refunded', 'completed'].includes(status)) {
        res.status(400).json({ error: 'Invalid transaction status.' });
        return;
      }

      const txRow = db
        .prepare('SELECT * FROM vet_transactions WHERE id = ?')
        .get(txId) as Record<string, unknown> | undefined;
      if (!txRow) {
        res.status(404).json({ error: 'Transaction not found.' });
        return;
      }

      db.transaction(() => {
        db.prepare(
          `UPDATE vet_transactions
           SET status = ?, payment_provider = CASE WHEN ? IN ('paid', 'completed') THEN 'manual_settlement' ELSE payment_provider END
           WHERE id = ?`,
        ).run(status, status, txId);

        if (txRow.appointment_id) {
          db.prepare('UPDATE vet_appointments SET payment_status = ? WHERE id = ?').run(
            status,
            Number(txRow.appointment_id),
          );
        }
      })();

      logActivity(
        'founder',
        req.vetAuth!.fullName,
        `Transaction #${txId} -> ${status}`,
        String(txRow.type),
      );
      res.json({ ok: true });
    },
  );

  app.patch(
    '/api/vet/founder/support/:id',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const id = Number(req.params.id);
      const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
      db.prepare('UPDATE vet_support_tickets SET status = ? WHERE id = ?').run(status, id);
      res.json({ ok: true });
    },
  );

  app.put(
    '/api/vet/founder/settings',
    requireVetRole('founder'),
    (req: AuthedRequest, res) => {
      const subFee = Math.max(50, Math.min(10000, Number(req.body?.monthly_subscription_egp ?? 500)));
      const commFee = Math.max(0, Math.min(2000, Number(req.body?.booking_commission_egp ?? 50)));
      const allowReg = req.body?.allow_new_doctor_registrations === false ? 0 : 1;
      const cancelHours = Math.max(1, Math.min(168, Number(req.body?.cancellation_window_hours ?? 12)));

      db.prepare(
        `UPDATE vet_platform_settings SET
          monthly_subscription_egp = ?, booking_commission_egp = ?,
          allow_new_doctor_registrations = ?, cancellation_window_hours = ?,
          updated_at = datetime('now')
         WHERE id = 1`,
      ).run(subFee, commFee, allowReg, cancelHours);

      logActivity(
        'founder',
        req.vetAuth!.fullName,
        'Updated Platform Settings',
        `Subscription: ${subFee} EGP · Commission: ${commFee} EGP`,
      );
      res.json({ settings: getPlatformSettings() });
    },
  );
}
