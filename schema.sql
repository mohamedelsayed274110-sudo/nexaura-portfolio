-- ============================================================================
-- NEXAURA Portfolio & Integrated Systems — Cloudflare D1 / SQLite Schema
-- Run remotely on Cloudflare D1:
--   npx wrangler d1 execute nexaura-db --remote --file=./schema.sql
-- Run locally for Wrangler dev:
--   npx wrangler d1 execute nexaura-db --local --file=./schema.sql
-- ============================================================================

PRAGMA foreign_keys = ON;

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
);

CREATE TABLE IF NOT EXISTS contact_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  project_type TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_credentials (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  visitor_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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
);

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
);

CREATE TABLE IF NOT EXISTS uploaded_media (
  filename TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Veterinary Care Platform Tables (Optional Integrated Module)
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

-- ============================================================================
-- Seed Portfolio Projects (Daleelak, LuXa, Vet Care)
-- ============================================================================

INSERT OR IGNORE INTO projects (
  slug, title_en, title_ar, category_en, category_ar,
  description_en, description_ar, cover_image, gallery_images,
  technologies, live_url, is_published, sort_order
) VALUES
(
  'daleelak',
  'Daleelak',
  'دليلك (Daleelak)',
  'Website Design & Development',
  'تصميم وتطوير المواقع',
  'Daleelak — modern bilingual (English & Arabic) business and services discovery platform engineered with a deep midnight-navy, royal sapphire, emerald, and warm gold interface for effortless search across cities.',
  'دليلك (Daleelak) — منصة عصرية ثنائية اللغة (العربية والإنجليزية) لاكتشاف الأعمال والخدمات في مصر بتصميم احترافي متعدد الألوان يجمع بين الكحلي الليلي والأزرق الملكي والأخضر الزمردي والذهبي.',
  '/src/assets/images/daleelak_ui_showcase_1796869653097.jpg',
  '["/src/assets/images/daleelak_ui_showcase_1796869653097.jpg","/src/assets/images/daleelak_mobile_preview_1796869653885.jpg"]',
  '["Bilingual AR/EN","Multi-Tone UI/UX","Smart Directory"]',
  'https://service-218549675609.europe-west2.run.app',
  1,
  1
),
(
  'luxa',
  'LuXa',
  'لوكسـا (LuXa)',
  'E-commerce Development',
  'تطوير المتاجر الإلكترونية',
  'LuXa — modern digital commerce experience in the Nexaura portfolio. Customize its complete case details, media gallery, technologies, and live link from the owner dashboard.',
  'LuXa — تجربة متجر رقمي حديث ضمن معرض أعمال نيكسورا. يمكنك تخصيص تفاصيل المشروع ومعرض الصور والتقنيات والرابط المباشر من لوحة تحكم المالك.',
  '/src/assets/images/project_luxa_cover_1796853823292.jpg',
  '["/src/assets/images/project_luxa_cover_1796853823292.jpg"]',
  '["E-commerce","UI/UX Design","Custom Systems"]',
  '',
  1,
  2
),
(
  'vet-care',
  'Vet Care',
  'فيـت كير (Vet Care)',
  'Custom Software & Systems',
  'الأنظمة والبرمجيات المخصصة',
  'Veridian Vet Care — luxury digital veterinary healthcare platform with pet medical records, vaccination ledgers, real-time appointment booking, online consultations, digital prescriptions, and dedicated portals for Pet Owners, Veterinarians, and Platform Founders.',
  'منصة Vet Care للرعاية البيطرية الفاخرة — نظام رقمي متكامل يضم السجلات الطبية للحيوانات الأليفة، وسجل التطعيمات، وحجز المواعيد الفوري، والاستشارات عبر الإنترنت، والوصفات الرقمية، ولوحات تحكم مخصصة للملاك والأطباء البيطريين وإدارة المنصة.',
  '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
  '["/src/assets/images/egyptian_vet_hero_1796869453802.jpg","/src/assets/images/egyptian_vet_wellness_1796869452319.jpg","/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg"]',
  '["Healthcare Platform","Booking Engine","Role-Based Portals"]',
  '/vet',
  1,
  3
);

-- ============================================================================
-- Seed Designs Showcase
-- ============================================================================

INSERT OR IGNORE INTO designs (
  id, title_en, title_ar, category_en, category_ar,
  description_en, description_ar, image_url, tools, is_published, sort_order
) VALUES
(
  1,
  'Aurum Midnight Ad Campaign',
  'حملة إعلانات Aurum التجارية الفاخرة',
  'Ad & Campaign Design',
  'تصميم الإعلانات والحملات',
  'Luxury commercial product campaign pairing moody chiaroscuro studio lighting, print-ready key visuals, and high-converting display ad banners.',
  'حملة إعلانات تجارية فاخرة تجمع بين الإضاءة الدعائية الدرامية واللوحات الإعلانية المطبوعة والرقمية عالية التأثير.',
  '/src/assets/images/design_ad_campaign_luxury_1796934300831.jpg',
  '["Commercial Art Direction","Print & Digital Ads","Key Visuals"]',
  1,
  1
),
(
  2,
  'Social Media Performance Ad Kit',
  'باقة تصاميم إعلانات السوشيال ميديا',
  'Social Media Ads',
  'إعلانات السوشيال ميديا',
  'Cohesive suite of high-converting Instagram feed posts, promotional flash-sale carousels, and story ad templates engineered for paid campaigns.',
  'مجموعة متكاملة من تصاميم إعلانات إنستغرام والستوري والعروض الترويجية المصممة لرفع التفاعل والمبيعات في الحملات الممولة.',
  '/src/assets/images/design_social_media_ads_1796934301061.jpg',
  '["Instagram & Stories","Paid Social Creatives","Campaign Kit"]',
  1,
  2
),
(
  3,
  'Urban Digital Billboard Campaign',
  'تصميم لوحات إعلانية رقمية (Billboard)',
  'Ad & Campaign Design',
  'تصميم الإعلانات والحملات',
  'High-visibility urban digital billboard and outdoor advertising creative designed with bold geometric contrast and clear instant readability.',
  'تصميم إعلان شاشات رقمية ولوحات طرق خارجية بتباين لوني قوي وخطوط واضحة تجذب الانتباه فوراً.',
  '/src/assets/images/design_billboard_outdoor_ad_1796934301415.jpg',
  '["Out-of-Home (OOH)","Large Format Print","Brand Campaign"]',
  1,
  3
),
(
  4,
  'Apex Financial Analytics UI',
  'تصميم واجهة منصة التحليلات المالية Apex',
  'UI/UX Design',
  'تصميم واجهات المستخدم',
  'High-clarity executive SaaS dashboard interface crafted with structured data visualizations, subtle depth planes, and precision typography.',
  'تصميم واجهة لوحة تحكم تنفيذية عالية الوضوح مع رسوم بيانية منظمة وتباين لوني احترافي وتجربة قراءة سلسة للبيانات.',
  '/src/assets/images/design_ui_dashboard_1796934108314.jpg',
  '["Figma","Design System","Data UI"]',
  1,
  4
),
(
  5,
  'Mercer & Co. Corporate Identity',
  'الهوية البصرية الكاملة لشركة ميرسر',
  'Brand Identity',
  'الهوية البصرية',
  'Comprehensive corporate branding system spanning logo geometry, matte stationery, brand guidelines monograph, and executive print collateral.',
  'منظومة هوية بصرية متكاملة تشمل هندسة الشعار، والمطبوعات الفاخرة، ودليل الهوية الإرشادي للشركات.',
  '/src/assets/images/design_brand_identity_1796934108315.jpg',
  '["Brand Guidelines","Typography","Print System"]',
  1,
  5
),
(
  6,
  'Pulse Wealth Mobile Experience',
  'تصميم تطبيق Pulse لإدارة الثروات',
  'Mobile UI Design',
  'تصميم تطبيقات الجوال',
  'Clean dark-slate and electric-blue mobile banking UI crafted for rapid portfolio checks, interactive charts, and frictionless daily transfers.',
  'تصميم تطبيق جوال بلغة بصرية داكنة ولمسات أزرق ملكي لعرض المحافظ الاستثمارية وإجراء المعاملات اليومية بسلاسة.',
  '/src/assets/images/design_mobile_app_1796934108033.jpg',
  '["iOS & Android UI","Figma","Motion Prototype"]',
  1,
  6
),
(
  7,
  'Luna & Sol Editorial Storefront',
  'تصميم متجر Luna & Sol الرقمي الفاخر',
  'Web Design',
  'تصميم المواقع',
  'Editorial e-commerce web concept pairing midnight navy, warm gold accents, and generous lookbook grids for luxury retail storytelling.',
  'تصميم موقع تجارة إلكترونية بطابع تحريري فاخر يمزج بين الكحلي العميق والذهبي الهادئ وشبكات عرض المنتجات الراقية.',
  '/src/assets/images/design_web_editorial_1796934109276.jpg',
  '["E-commerce UI","Art Direction","Responsive Grid"]',
  1,
  7
);

-- ============================================================================
-- Seed Client Testimonials
-- ============================================================================

INSERT OR IGNORE INTO testimonials (
  id, client_name_en, client_name_ar, role_en, role_ar,
  company_en, company_ar, project_name, quote_en, quote_ar,
  is_published, sort_order
) VALUES
(
  1,
  'Tarek El-Sherif',
  'طارق الشريف',
  'Founder & Product Lead',
  'المؤسس وقائد المنتج',
  'Daleelak Directory',
  'منصة دليلك',
  'Daleelak',
  'Before working with Nexaura, our service listings felt fragmented across Arabic and English views. They redesigned the entire platform architecture, cut search friction in half, and delivered a crisp bilingual experience our users trust daily.',
  'قبل التعاون مع نيكسورا كانت تجربة البحث بين العربية والإنجليزية مشتتة. أعاد الفريق بناء المنصة بالكامل بتصميم ثنائي اللغة واضح وسريع، مما سهّل وصول العملاء إلى الخدمات المحلية بشكل يومي.',
  1,
  1
),
(
  2,
  'Salma Mansour',
  'سلمى منصور',
  'Creative Brand Director',
  'مديرة العلامة التجارية',
  'LuXa Studio',
  'علامة لوكسا (LuXa)',
  'LuXa',
  'Nexaura translated our visual identity into a fast, refined digital showcase without losing minimalism or mobile responsiveness. Every visual detail and campaign layout elevated how clients perceive our brand.',
  'ترجمت نيكسورا هويتنا البصرية إلى منصة رقمية سريعة وراقية تحافظ على البساطة وسهولة التصفح على الهاتف، وهو ما رفع ثقة عملائنا في علامتنا التجارية منذ اليوم الأول.',
  1,
  2
),
(
  3,
  'Dr. Nourhan El-Masry',
  'د. نورهان المصري',
  'Medical Director',
  'المديرة الطبية',
  'Veridian Vet Care',
  'منصة Vet Care البيطرية',
  'Vet Care',
  'Replacing paper clinic schedules with Nexaura’s booking and medical records system eliminated double bookings and gave pet owners instant access to vaccination histories and prescriptions.',
  'استبدال الجداول الورقية بنظام الحجوزات والسجلات الطبية من نيكسورا أنهى تماماً تعارض المواعيد، ومنح أصحاب الحيوانات الأليفة وصولاً فورياً لسجلات التطعيم والوصفات الطبية.',
  1,
  3
);

-- ============================================================================
-- Seed Veterinary Care Platform Settings & Catalog
-- ============================================================================

INSERT OR IGNORE INTO vet_platform_settings (
  id, monthly_subscription_egp, booking_commission_egp,
  allow_new_doctor_registrations, cancellation_window_hours
) VALUES (1, 500, 50, 1, 12);
