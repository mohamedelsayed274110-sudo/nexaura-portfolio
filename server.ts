import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import Database from 'better-sqlite3';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import type { SiteSettings } from './src/types.ts';
import { registerVetRoutes } from './server/vetRoutes.ts';
import { createCleanProjectZip } from './server/zipExport.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_PROJECTS = 10;
const MAX_DESIGNS = 30;
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const DB_PATH = path.resolve(process.cwd(), 'nexaura.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize Database Schema
db.exec(`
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
`);

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  company_name: 'NEXAURA',
  hero_kicker_en: 'Digital Solutions & Software Engineering',
  hero_kicker_ar: 'الحلول الرقمية وهندسة البرمجيات',
  hero_title_en: 'Engineering digital experiences that move businesses forward',
  hero_title_ar: 'نصمم ونطور تجارب رقمية تدفع أعمالك نحو الأمام',
  hero_subtitle_en:
    'We design and develop high-performance websites, e-commerce platforms, mobile applications, and custom software systems built for modern organizations.',
  hero_subtitle_ar:
    'نصمم ونطور المواقع الإلكترونية الاحترافية، والمتاجر الإلكترونية، وتطبيقات الهواتف الذكية، والأنظمة البرمجية المخصصة للشركات الطموحة.',
  hero_cta_en: 'Start a Project',
  hero_cta_ar: 'ابدأ مشروعك',
  hero_image: '/src/assets/images/hero_nexaura_studio_1796853822854.jpg',
  about_title_en: 'About Nexaura',
  about_title_ar: 'عن نيكسورا',
  about_intro_en:
    'Nexaura is a creative digital solutions company dedicated to transforming ideas into powerful digital experiences. We specialize in website design and development, e-commerce solutions, mobile applications, and custom software systems.',
  about_intro_ar:
    'نيكسورا هي شركة حلول رقمية إبداعية مكرسة لتحويل الأفكار إلى تجارب رقمية قوية. نتخصص في تصميم وتطوير المواقع الإلكترونية، وحلول التجارة الإلكترونية، وتطبيقات الهواتف الذكية، والأنظمة البرمجية المخصصة.',
  about_mission_en:
    "Our mission is to help businesses grow through innovative technology, thoughtful design, and reliable digital solutions. We don't just build digital products. We create experiences that move businesses forward.",
  about_mission_ar:
    'مهمتنا هي مساعدة الشركات على النمو من خلال التكنولوجيا المبتكرة، والتصميم المدروس، والحلول الرقمية الموثوقة. نحن لا نبني منتجات رقمية فحسب، بل نصنع تجارب تدفع الأعمال نحو الأمام.',
  about_image: '/src/assets/images/about_nexaura_craft_1796853822583.jpg',
  services_title_en: 'Our Services',
  services_title_ar: 'خدماتنا',
  services_subtitle_en:
    'End-to-end digital capabilities crafted with architectural precision, modern technology, and clean design.',
  services_subtitle_ar:
    'قدرات رقمية متكاملة مصممة بدقة هندسية وتقنيات حديثة وتجربة مستخدم راقية.',
  services: [
    {
      id: 'web-dev',
      icon: 'globe',
      title_en: 'Website Design & Development',
      title_ar: 'تصميم وتطوير المواقع الإلكترونية',
      description_en:
        'Fast, responsive corporate websites and bespoke web platforms engineered for clarity, search performance, and conversion.',
      description_ar:
        'مواقع شركات سريعة ومتجاوبة ومنصات ويب مخصصة مصممة للوضوح والأداء العالي وتجربة المستخدم.',
    },
    {
      id: 'ecommerce',
      icon: 'shopping-bag',
      title_en: 'E-commerce Development',
      title_ar: 'تطوير المتاجر الإلكترونية',
      description_en:
        'Scalable online storefronts with streamlined checkout flows, inventory integration, and tailored merchandising experiences.',
      description_ar:
        'متاجر إلكترونية قابلة للتوسع مع مسارات شراء سلسة وإدارة مخزون وتجارب تسوق مخصصة.',
    },
    {
      id: 'mobile-apps',
      icon: 'smartphone',
      title_en: 'Mobile Application Development',
      title_ar: 'تطوير تطبيقات الهواتف الذكية',
      description_en:
        'Native-feel iOS and Android mobile applications crafted with fluid interfaces, offline resilience, and dependable backends.',
      description_ar:
        'تطبيقات iOS و Android بواجهات سلسة وأداء موثوق وبنية خلفية متكاملة.',
    },
    {
      id: 'custom-software',
      icon: 'cpu',
      title_en: 'Custom Software & Systems',
      title_ar: 'الأنظمة والبرمجيات المخصصة',
      description_en:
        'Tailored internal platforms, dashboards, and automated workflows designed around your exact operational requirements.',
      description_ar:
        'منصات داخلية ولوحات تحكم وأنظمة أتمتة مصممة خصيصاً لتلائم احتياجاتك التشغيلية.',
    },
    {
      id: 'ui-ux',
      icon: 'layers',
      title_en: 'UI/UX Design',
      title_ar: 'تصميم واجهات وتجربة المستخدم',
      description_en:
        'Human-centered interface architecture, design systems, and interactive prototypes built for intuitive usability.',
      description_ar:
        'تصميم واجهات متمحور حول الإنسان وأنظمة تصميم ونماذج تفاعلية لسهولة استخدام فائقة.',
    },
    {
      id: 'digital-solutions',
      icon: 'sparkles',
      title_en: 'Digital Solutions',
      title_ar: 'الحلول الرقمية المتكاملة',
      description_en:
        'Strategic technology consulting, cloud deployment, and digital transformation built to support long-term business growth.',
      description_ar:
        'استشارات تقنية استراتيجية ونشر سحابي وحلول تحول رقمي تدعم نمو الأعمال على المدى الطويل.',
    },
  ],
  portfolio_title_en: 'Our Portfolio',
  portfolio_title_ar: 'أعمالنا ومشاريعنا',
  portfolio_subtitle_en:
    'Selected platforms and digital experiences designed and engineered by Nexaura.',
  portfolio_subtitle_ar:
    'مختارات من المنصات والتجارب الرقمية التي صممتها وطورتها نيكسورا.',
  process_title_en: 'Our Process',
  process_title_ar: 'منهجية العمل',
  process_subtitle_en:
    'A disciplined four-stage engineering and design process from initial concept to live deployment.',
  process_subtitle_ar:
    'منهجية عمل دقيقة من أربع مراحل تبدأ من الفكرة الأولى وحتى الإطلاق والتطوير المستمر.',
  process_steps: [
    {
      id: 'discovery',
      number: '01',
      title_en: 'Discovery & Strategy',
      title_ar: 'الاستكشاف والتخطيط',
      description_en:
        'We define business goals, user journeys, and technical architecture to establish a clear blueprint before writing code.',
      description_ar:
        'نحدد أهداف العمل ورحلة المستخدم والبنية التقنية لوضع مخطط واضح قبل بدء التنفيذ.',
    },
    {
      id: 'design',
      number: '02',
      title_en: 'Architecture & UI/UX',
      title_ar: 'التصميم وبنية التجربة',
      description_en:
        'We craft clean visual systems, interactive prototypes, and responsive layouts tailored to both Arabic RTL and English LTR experiences.',
      description_ar:
        'نصمم أنظمة بصرية واضحة ونماذج تفاعلية وتخطيطات متجاوبة تدعم العربية والإنجليزية بدقة.',
    },
    {
      id: 'build',
      number: '03',
      title_en: 'Engineering & Quality',
      title_ar: 'التطوير وضمان الجودة',
      description_en:
        'Our engineers build resilient, secure full-stack software with clean APIs, optimized assets, and cross-device testing.',
      description_ar:
        'يبني مهندسونا برمجيات آمنة وموثوقة مع واجهات برمجة نظيفة واختبار شامل على جميع الأجهزة.',
    },
    {
      id: 'launch',
      number: '04',
      title_en: 'Launch & Evolution',
      title_ar: 'الإطلاق والتطوير المستمر',
      description_en:
        'We deploy to production, verify performance, and remain a long-term partner as your digital product scales.',
      description_ar:
        'نطلق المشروع على بيئة الإنتاج ونتحقق من الأداء ونواصل دعمه وتطويره مع توسع أعمالك.',
    },
  ],
  contact_title_en: 'Contact Us',
  contact_title_ar: 'تواصل معنا',
  contact_subtitle_en:
    'Ready to build your next website, store, mobile app, or custom system? Share your project details or reach our team directly on Instagram.',
  contact_subtitle_ar:
    'هل أنت مستعد لبناء موقعك أو متجرك أو تطبيقك أو نظامك المخصص؟ شاركنا تفاصيل مشروعك أو تواصل معنا مباشرة عبر إنستغرام.',
  customer_service_cta_en:
    'Direct customer service & project consultations available via our official Instagram channel.',
  customer_service_cta_ar:
    'خدمة العملاء المباشرة واستشارات المشاريع متاحة عبر حسابنا الرسمي على إنستغرام.',
  contact_email: 'nexaura.contact.5@gmail.com',
  contact_phone: '',
  location_en: 'International Digital Solutions Studio',
  location_ar: 'استوديو دولي للحلول الرقمية',
  instagram_url: 'https://www.instagram.com/nexaaura5?dmpr=MXV1bHZhYmY2MXhlcA==',
  linkedin_url: '',
  x_url: '',
  github_url: '',
};

function seedDatabaseIfEmpty() {
  const existingSetting = db
    .prepare('SELECT value FROM site_settings WHERE key = ?')
    .get('main') as { value: string } | undefined;

  if (!existingSetting) {
    db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)').run(
      'main',
      JSON.stringify(DEFAULT_SITE_SETTINGS),
    );
  } else {
    try {
      const parsed = JSON.parse(existingSetting.value) as Record<string, unknown>;
      let changed = false;
      if ('website_url' in parsed) {
        delete parsed.website_url;
        changed = true;
      }
      if (
        !parsed.contact_email ||
        parsed.contact_email === 'contact@nexaura.digital' ||
        parsed.contact_email === 'contact@nexaura.tech'
      ) {
        parsed.contact_email = 'nexaura.contact.5@gmail.com';
        changed = true;
      }
      if (changed) {
        db.prepare('UPDATE site_settings SET value = ? WHERE key = ?').run(
          JSON.stringify(parsed),
          'main',
        );
      }
    } catch {
      // ignore malformed json
    }
  }

  const projectCountRow = db
    .prepare('SELECT COUNT(*) as count FROM projects')
    .get() as { count: number };

  if (projectCountRow.count === 0) {
    const insertProject = db.prepare(`
      INSERT INTO projects (
        slug, title_en, title_ar, category_en, category_ar,
        description_en, description_ar, cover_image, gallery_images,
        technologies, live_url, is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedProjects = [
      {
        slug: 'daleelak',
        title_en: 'Daleelak',
        title_ar: 'دليلك (Daleelak)',
        category_en: 'Website Design & Development',
        category_ar: 'تصميم وتطوير المواقع',
        description_en:
          'Daleelak — modern bilingual (English & Arabic) business and services discovery platform engineered with a deep midnight-navy, royal sapphire, emerald, and warm gold interface for effortless search across cities.',
        description_ar:
          'دليلك (Daleelak) — منصة عصرية ثنائية اللغة (العربية والإنجليزية) لاكتشاف الأعمال والخدمات في مصر بتصميم احترافي متعدد الألوان يجمع بين الكحلي الليلي والأزرق الملكي والأخضر الزمردي والذهبي.',
        cover_image: '/src/assets/images/daleelak_ui_showcase_1796869653097.jpg',
        gallery_images: [
          '/src/assets/images/daleelak_ui_showcase_1796869653097.jpg',
          '/src/assets/images/daleelak_mobile_preview_1796869653885.jpg',
        ],
        technologies: ['Bilingual AR/EN', 'Multi-Tone UI/UX', 'Smart Directory'],
        live_url: 'https://service-218549675609.europe-west2.run.app',
        is_published: 1,
        sort_order: 1,
      },
      {
        slug: 'luxa',
        title_en: 'LuXa',
        title_ar: 'لوكسـا (LuXa)',
        category_en: 'E-commerce Development',
        category_ar: 'تطوير المتاجر الإلكترونية',
        description_en:
          'LuXa — modern digital commerce experience in the Nexaura portfolio. Customize its complete case details, media gallery, technologies, and live link from the owner dashboard.',
        description_ar:
          'LuXa — تجربة متجر رقمي حديث ضمن معرض أعمال نيكسورا. يمكنك تخصيص تفاصيل المشروع ومعرض الصور والتقنيات والرابط المباشر من لوحة تحكم المالك.',
        cover_image: '/src/assets/images/project_luxa_cover_1796853823292.jpg',
        gallery_images: [
          '/src/assets/images/project_luxa_cover_1796853823292.jpg',
        ],
        technologies: ['E-commerce', 'UI/UX Design', 'Custom Systems'],
        live_url: '',
        is_published: 1,
        sort_order: 2,
      },
      {
        slug: 'vet-care',
        title_en: 'Vet Care',
        title_ar: 'فيـت كير (Vet Care)',
        category_en: 'Custom Software & Systems',
        category_ar: 'الأنظمة والبرمجيات المخصصة',
        description_en:
          'Veridian Vet Care — luxury digital veterinary healthcare platform with pet medical records, vaccination ledgers, real-time appointment booking, online consultations, digital prescriptions, and dedicated portals for Pet Owners, Veterinarians, and Platform Founders.',
        description_ar:
          'منصة Vet Care للرعاية البيطرية الفاخرة — نظام رقمي متكامل يضم السجلات الطبية للحيوانات الأليفة، وسجل التطعيمات، وحجز المواعيد الفوري، والاستشارات عبر الإنترنت، والوصفات الرقمية، ولوحات تحكم مخصصة للملاك والأطباء البيطريين وإدارة المنصة.',
        cover_image: '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
        gallery_images: [
          '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
          '/src/assets/images/egyptian_vet_wellness_1796869452319.jpg',
          '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg',
        ],
        technologies: ['Healthcare Platform', 'Booking Engine', 'Role-Based Portals'],
        live_url: '/vet',
        is_published: 1,
        sort_order: 3,
      },
    ];

    const tx = db.transaction(() => {
      for (const p of seedProjects) {
        insertProject.run(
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
          p.is_published,
          p.sort_order,
        );
      }
    });
    tx();
  } else {
    db.transaction(() => {
      // Remove Nexaura Live Showcase from portfolio
      db.prepare("DELETE FROM projects WHERE slug = 'nexaura-platform'").run();

      // Upgrade Daleelak with bilingual EN/AR details, multi-color showcase imagery & official Cloud Run link
      db.prepare(
        `UPDATE projects
         SET title_en = 'Daleelak',
             title_ar = 'دليلك (Daleelak)',
             description_en = ?,
             description_ar = ?,
             cover_image = ?,
             gallery_images = ?,
             technologies = ?,
             live_url = 'https://service-218549675609.europe-west2.run.app',
             sort_order = 1
         WHERE slug = 'daleelak'`,
      ).run(
        'Daleelak — modern bilingual (English & Arabic) business and services discovery platform engineered with a deep midnight-navy, royal sapphire, emerald, and warm gold interface for effortless search across cities.',
        'دليلك (Daleelak) — منصة عصرية ثنائية اللغة (العربية والإنجليزية) لاكتشاف الأعمال والخدمات في مصر بتصميم احترافي متعدد الألوان يجمع بين الكحلي الليلي والأزرق الملكي والأخضر الزمردي والذهبي.',
        '/src/assets/images/daleelak_ui_showcase_1796869653097.jpg',
        JSON.stringify([
          '/src/assets/images/daleelak_ui_showcase_1796869653097.jpg',
          '/src/assets/images/daleelak_mobile_preview_1796869653885.jpg',
        ]),
        JSON.stringify(['Bilingual AR/EN', 'Multi-Tone UI/UX', 'Smart Directory']),
      );

      // Keep LuXa before Vet Care
      db.prepare("UPDATE projects SET sort_order = 2 WHERE slug = 'luxa'").run();

      const existingVetProject = db
        .prepare('SELECT id FROM projects WHERE slug = ?')
        .get('vet-care');
      if (!existingVetProject) {
        db.prepare(
          `INSERT INTO projects (
            slug, title_en, title_ar, category_en, category_ar,
            description_en, description_ar, cover_image, gallery_images,
            technologies, live_url, is_published, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          'vet-care',
          'Vet Care',
          'فيـت كير (Vet Care)',
          'Custom Software & Systems',
          'الأنظمة والبرمجيات المخصصة',
          'Veridian Vet Care — luxury digital veterinary healthcare platform with pet medical records, vaccination ledgers, real-time appointment booking, online consultations, digital prescriptions, and dedicated portals for Pet Owners, Veterinarians, and Platform Founders.',
          'منصة Vet Care للرعاية البيطرية الفاخرة — نظام رقمي متكامل يضم السجلات الطبية للحيوانات الأليفة، وسجل التطعيمات، وحجز المواعيد الفوري، والاستشارات عبر الإنترنت، والوصفات الرقمية، ولوحات تحكم مخصصة للملاك والأطباء البيطريين وإدارة المنصة.',
          '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
          JSON.stringify([
            '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
            '/src/assets/images/egyptian_vet_wellness_1796869452319.jpg',
            '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg',
          ]),
          JSON.stringify(['Healthcare Platform', 'Booking Engine', 'Role-Based Portals']),
          '/vet',
          1,
          3,
        );
      } else {
        db.prepare(
          `UPDATE projects
           SET cover_image = ?, gallery_images = ?, sort_order = 3
           WHERE slug = 'vet-care'`,
        ).run(
          '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
          JSON.stringify([
            '/src/assets/images/egyptian_vet_hero_1796869453802.jpg',
            '/src/assets/images/egyptian_vet_wellness_1796869452319.jpg',
            '/src/assets/images/egyptian_vet_doctor_1_1796869452369.jpg',
          ]),
        );
      }
    })();
  }

  const adSeedDesigns = [
    {
      title_en: 'Aurum Midnight Ad Campaign',
      title_ar: 'حملة إعلانات Aurum التجارية الفاخرة',
      category_en: 'Ad & Campaign Design',
      category_ar: 'تصميم الإعلانات والحملات',
      description_en:
        'Luxury commercial product campaign pairing moody chiaroscuro studio lighting, print-ready key visuals, and high-converting display ad banners.',
      description_ar:
        'حملة إعلانات تجارية فاخرة تجمع بين الإضاءة الدعائية الدرامية واللوحات الإعلانية المطبوعة والرقمية عالية التأثير.',
      image_url: '/src/assets/images/design_ad_campaign_luxury_1796934300831.jpg',
      tools: ['Commercial Art Direction', 'Print & Digital Ads', 'Key Visuals'],
      is_published: 1,
      sort_order: 1,
    },
    {
      title_en: 'Social Media Performance Ad Kit',
      title_ar: 'باقة تصاميم إعلانات السوشيال ميديا',
      category_en: 'Social Media Ads',
      category_ar: 'إعلانات السوشيال ميديا',
      description_en:
        'Cohesive suite of high-converting Instagram feed posts, promotional flash-sale carousels, and story ad templates engineered for paid campaigns.',
      description_ar:
        'مجموعة متكاملة من تصاميم إعلانات إنستغرام والستوري والعروض الترويجية المصممة لرفع التفاعل والمبيعات في الحملات الممولة.',
      image_url: '/src/assets/images/design_social_media_ads_1796934301061.jpg',
      tools: ['Instagram & Stories', 'Paid Social Creatives', 'Campaign Kit'],
      is_published: 1,
      sort_order: 2,
    },
    {
      title_en: 'Urban Digital Billboard Campaign',
      title_ar: 'تصميم لوحات إعلانية رقمية (Billboard)',
      category_en: 'Ad & Campaign Design',
      category_ar: 'تصميم الإعلانات والحملات',
      description_en:
        'High-visibility urban digital billboard and outdoor advertising creative designed with bold geometric contrast and clear instant readability.',
      description_ar:
        'تصميم إعلان شاشات رقمية ولوحات طرق خارجية بتباين لوني قوي وخطوط واضحة تجذب الانتباه فوراً.',
      image_url: '/src/assets/images/design_billboard_outdoor_ad_1796934301415.jpg',
      tools: ['Out-of-Home (OOH)', 'Large Format Print', 'Brand Campaign'],
      is_published: 1,
      sort_order: 3,
    },
  ];

  const designCountRow = db
    .prepare('SELECT COUNT(*) as count FROM designs')
    .get() as { count: number };

  const insertDesign = db.prepare(`
    INSERT INTO designs (
      title_en, title_ar, category_en, category_ar,
      description_en, description_ar, image_url, tools,
      is_published, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  if (designCountRow.count === 0) {
    const seedDesigns = [
      ...adSeedDesigns,
      {
        title_en: 'Apex Financial Analytics UI',
        title_ar: 'تصميم واجهة منصة التحليلات المالية Apex',
        category_en: 'UI/UX Design',
        category_ar: 'تصميم واجهات المستخدم',
        description_en:
          'High-clarity executive SaaS dashboard interface crafted with structured data visualizations, subtle depth planes, and precision typography.',
        description_ar:
          'تصميم واجهة لوحة تحكم تنفيذية عالية الوضوح مع رسوم بيانية منظمة وتباين لوني احترافي وتجربة قراءة سلسة للبيانات.',
        image_url: '/src/assets/images/design_ui_dashboard_1796934108314.jpg',
        tools: ['Figma', 'Design System', 'Data UI'],
        is_published: 1,
        sort_order: 4,
      },
      {
        title_en: 'Mercer & Co. Corporate Identity',
        title_ar: 'الهوية البصرية الكاملة لشركة ميرسر',
        category_en: 'Brand Identity',
        category_ar: 'الهوية البصرية',
        description_en:
          'Comprehensive corporate branding system spanning logo geometry, matte stationery, brand guidelines monograph, and executive print collateral.',
        description_ar:
          'منظومة هوية بصرية متكاملة تشمل هندسة الشعار، والمطبوعات الفاخرة، ودليل الهوية الإرشادي للشركات.',
        image_url: '/src/assets/images/design_brand_identity_1796934108315.jpg',
        tools: ['Brand Guidelines', 'Typography', 'Print System'],
        is_published: 1,
        sort_order: 5,
      },
      {
        title_en: 'Pulse Wealth Mobile Experience',
        title_ar: 'تصميم تطبيق Pulse لإدارة الثروات',
        category_en: 'Mobile UI Design',
        category_ar: 'تصميم تطبيقات الجوال',
        description_en:
          'Clean dark-slate and electric-blue mobile banking UI crafted for rapid portfolio checks, interactive charts, and frictionless daily transfers.',
        description_ar:
          'تصميم تطبيق جوال بلغة بصرية داكنة ولمسات أزرق ملكي لعرض المحافظ الاستثمارية وإجراء المعاملات اليومية بسلاسة.',
        image_url: '/src/assets/images/design_mobile_app_1796934108033.jpg',
        tools: ['iOS & Android UI', 'Figma', 'Motion Prototype'],
        is_published: 1,
        sort_order: 6,
      },
      {
        title_en: 'Luna & Sol Editorial Storefront',
        title_ar: 'تصميم متجر Luna & Sol الرقمي الفاخر',
        category_en: 'Web Design',
        category_ar: 'تصميم المواقع',
        description_en:
          'Editorial e-commerce web concept pairing midnight navy, warm gold accents, and generous lookbook grids for luxury retail storytelling.',
        description_ar:
          'تصميم موقع تجارة إلكترونية بطابع تحريري فاخر يمزج بين الكحلي العميق والذهبي الهادئ وشبكات عرض المنتجات الراقية.',
        image_url: '/src/assets/images/design_web_editorial_1796934109276.jpg',
        tools: ['E-commerce UI', 'Art Direction', 'Responsive Grid'],
        is_published: 1,
        sort_order: 7,
      },
    ];

    db.transaction(() => {
      for (const d of seedDesigns) {
        insertDesign.run(
          d.title_en,
          d.title_ar,
          d.category_en,
          d.category_ar,
          d.description_en,
          d.description_ar,
          d.image_url,
          JSON.stringify(d.tools),
          d.is_published,
          d.sort_order,
        );
      }
    })();
  } else {
    const hasAdCampaign = db
      .prepare('SELECT id FROM designs WHERE title_en = ?')
      .get('Aurum Midnight Ad Campaign');
    if (!hasAdCampaign) {
      db.transaction(() => {
        db.prepare('UPDATE designs SET sort_order = sort_order + 3').run();
        for (const d of adSeedDesigns) {
          insertDesign.run(
            d.title_en,
            d.title_ar,
            d.category_en,
            d.category_ar,
            d.description_en,
            d.description_ar,
            d.image_url,
            JSON.stringify(d.tools),
            d.is_published,
            d.sort_order,
          );
        }
      })();
    }
  }

  const testimonialCountRow = db
    .prepare('SELECT COUNT(*) as count FROM testimonials')
    .get() as { count: number };

  if (testimonialCountRow.count === 0) {
    const insertTestimonial = db.prepare(`
      INSERT INTO testimonials (
        client_name_en, client_name_ar, role_en, role_ar,
        company_en, company_ar, project_name, quote_en, quote_ar,
        is_published, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const seedTestimonials = [
      {
        client_name_en: 'Tarek El-Sherif',
        client_name_ar: 'طارق الشريف',
        role_en: 'Founder & Product Lead',
        role_ar: 'المؤسس وقائد المنتج',
        company_en: 'Daleelak Directory',
        company_ar: 'منصة دليلك',
        project_name: 'Daleelak',
        quote_en:
          'Before working with Nexaura, our service listings felt fragmented across Arabic and English views. They redesigned the entire platform architecture, cut search friction in half, and delivered a crisp bilingual experience our users trust daily.',
        quote_ar:
          'قبل التعاون مع نيكسورا كانت تجربة البحث بين العربية والإنجليزية مشتتة. أعاد الفريق بناء المنصة بالكامل بتصميم ثنائي اللغة واضح وسريع، مما سهّل وصول العملاء إلى الخدمات المحلية بشكل يومي.',
        is_published: 1,
        sort_order: 1,
      },
      {
        client_name_en: 'Salma Mansour',
        client_name_ar: 'سلمى منصور',
        role_en: 'Creative Brand Director',
        role_ar: 'مديرة العلامة التجارية',
        company_en: 'LuXa Studio',
        company_ar: 'علامة لوكسا (LuXa)',
        project_name: 'LuXa',
        quote_en:
          'Nexaura translated our visual identity into a fast, refined digital showcase without losing minimalism or mobile responsiveness. Every visual detail and campaign layout elevated how clients perceive our brand.',
        quote_ar:
          'ترجمت نيكسورا هويتنا البصرية إلى منصة رقمية سريعة وراقية تحافظ على البساطة وسهولة التصفح على الهاتف، وهو ما رفع ثقة عملائنا في علامتنا التجارية منذ اليوم الأول.',
        is_published: 1,
        sort_order: 2,
      },
      {
        client_name_en: 'Dr. Nourhan El-Masry',
        client_name_ar: 'د. نورهان المصري',
        role_en: 'Medical Director',
        role_ar: 'المديرة الطبية',
        company_en: 'Veridian Vet Care',
        company_ar: 'منصة Vet Care البيطرية',
        project_name: 'Vet Care',
        quote_en:
          'Replacing paper clinic schedules with Nexaura’s booking and medical records system eliminated double bookings and gave pet owners instant access to vaccination histories and prescriptions.',
        quote_ar:
          'استبدال الجداول الورقية بنظام الحجوزات والسجلات الطبية من نيكسورا أنهى تماماً تعارض المواعيد، ومنح أصحاب الحيوانات الأليفة وصولاً فورياً لسجلات التطعيم والوصفات الطبية.',
        is_published: 1,
        sort_order: 3,
      },
    ];

    db.transaction(() => {
      for (const t of seedTestimonials) {
        insertTestimonial.run(
          t.client_name_en,
          t.client_name_ar,
          t.role_en,
          t.role_ar,
          t.company_en,
          t.company_ar,
          t.project_name,
          t.quote_en,
          t.quote_ar,
          t.is_published,
          t.sort_order,
        );
      }
    })();
  }
}

seedDatabaseIfEmpty();

// Security & Helper Functions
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

function clampString(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || `project-${crypto.randomBytes(3).toString('hex')}`;
}

function parseJsonArray(raw: string): string[] {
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
    cover_image: String(row.cover_image),
    gallery_images: parseJsonArray(String(row.gallery_images || '[]')),
    technologies: parseJsonArray(String(row.technologies || '[]')),
    live_url: String(row.live_url || ''),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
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
    tools: parseJsonArray(String(row.tools || '[]')),
    is_published: Boolean(row.is_published),
    sort_order: Number(row.sort_order),
    created_at: String(row.created_at),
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
    created_at: String(row.created_at),
  };
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function verifyPasswordAgainstScrypt(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPasscode(candidate: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function hasStoredAdminCredential(): boolean {
  const row = db.prepare('SELECT id FROM admin_credentials WHERE id = 1').get();
  return Boolean(row);
}

function issueSessionToken(): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(Date.now());
  db.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').run(
    tokenHash,
    expiresAt,
  );
  return rawToken;
}

function verifySessionToken(authHeader: string | undefined): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return false;
  const tokenHash = hashToken(token);
  const row = db
    .prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { expires_at: number } | undefined;
  if (!row) return false;
  if (row.expires_at < Date.now()) {
    db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return false;
  }
  return true;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!verifySessionToken(req.headers.authorization)) {
    res.status(401).json({ error: 'Unauthorized. Valid owner session required.' });
    return;
  }
  next();
}

// Simple in-memory login rate limiter per IP
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Multer configuration for safe image uploads
const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const extMap: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/webp': '.webp',
    };
    const ext = extMap[file.mimetype] || '.jpg';
    cb(null, `${crypto.randomBytes(16).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (
      file.mimetype === 'image/jpeg' ||
      file.mimetype === 'image/png' ||
      file.mimetype === 'image/webp'
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WEBP images are allowed.'));
    }
  },
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Security headers + explicit origin CORS for Cloudflare Workers / Pages frontend
  const allowedOrigins = new Set<string>(['https://nexaura.pages.dev']);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  if (process.env.ALLOWED_ORIGINS) {
    for (const rawOrigin of process.env.ALLOWED_ORIGINS.split(',')) {
      const candidate = rawOrigin.trim();
      if (!candidate) continue;
      try {
        allowedOrigins.add(new URL(candidate).origin);
      } catch {
        // ignore invalid origin
      }
    }
  }

  const isAllowedOrigin = (origin: string): boolean => {
    if (allowedOrigins.has(origin)) return true;
    try {
      const parsed = new URL(origin);
      return (
        parsed.protocol === 'https:' &&
        (parsed.hostname.endsWith('.workers.dev') || parsed.hostname.endsWith('.pages.dev'))
      );
    } catch {
      return false;
    }
  };

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const origin = req.headers.origin;
    if (origin && isAllowedOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  // Safe uploaded image serving with path confinement
  app.get('/uploads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename || '');
    if (!/^[a-f0-9]+\.(jpg|png|webp)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(403).end();
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.sendFile(resolved);
  });

  // ---------------- PUBLIC API ROUTES ----------------

  app.get('/api/site-data', (_req, res) => {
    const row = db
      .prepare('SELECT value FROM site_settings WHERE key = ?')
      .get('main') as { value: string } | undefined;
    const settings: SiteSettings = row
      ? { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(row.value) }
      : DEFAULT_SITE_SETTINGS;

    const projectRows = db
      .prepare(
        'SELECT * FROM projects WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT ?',
      )
      .all(MAX_PROJECTS) as Array<Record<string, unknown>>;

    const designRows = db
      .prepare(
        'SELECT * FROM designs WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT ?',
      )
      .all(MAX_DESIGNS) as Array<Record<string, unknown>>;

    const testimonialRows = db
      .prepare(
        'SELECT * FROM testimonials WHERE is_published = 1 ORDER BY sort_order ASC, id ASC LIMIT 24',
      )
      .all() as Array<Record<string, unknown>>;

    res.json({
      settings,
      projects: projectRows.map(mapProjectRow),
      designs: designRows.map(mapDesignRow),
      testimonials: testimonialRows.map(mapTestimonialRow),
    });
  });

  app.post('/api/analytics/track', (req, res) => {
    const eventType = clampString(req.body?.event_type, 40);
    const targetId = clampString(req.body?.target_id, 80);
    if (!['page_view', 'project_view'].includes(eventType)) {
      res.status(400).json({ error: 'Invalid event type' });
      return;
    }
    const daySalt = new Date().toISOString().slice(0, 10);
    const ip = req.ip || 'unknown';
    const visitorHash = crypto
      .createHash('sha256')
      .update(`${ip}:${req.headers['user-agent'] || ''}:${daySalt}`)
      .digest('hex')
      .slice(0, 16);

    db.prepare(
      'INSERT INTO analytics_events (event_type, target_id, visitor_hash) VALUES (?, ?, ?)',
    ).run(eventType, targetId, visitorHash);

    res.json({ ok: true });
  });

  app.post('/api/contact', (req, res) => {
    const name = clampString(req.body?.name, 120);
    const email = clampString(req.body?.email, 160);
    const projectType = clampString(req.body?.project_type, 100);
    const message = clampString(req.body?.message, 3000);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name.' });
      return;
    }
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!projectType) {
      res.status(400).json({ error: 'Please select a project type.' });
      return;
    }
    if (message.length < 10) {
      res.status(400).json({ error: 'Please provide a brief project description (at least 10 characters).' });
      return;
    }

    const info = db
      .prepare(
        'INSERT INTO contact_requests (name, email, project_type, message) VALUES (?, ?, ?, ?)',
      )
      .run(name, email, projectType, message);

    db.prepare(
      'INSERT INTO analytics_events (event_type, target_id, visitor_hash) VALUES (?, ?, ?)',
    ).run('contact_submit', projectType, '');

    res.status(201).json({ id: Number(info.lastInsertRowid), ok: true });
  });

  // ---------------- ADMIN AUTH ROUTES ----------------

  app.get('/api/admin/status', (req, res) => {
    const envPass = getEnvPasscode();
    const configured = Boolean(envPass) || hasStoredAdminCredential();
    const authenticated = verifySessionToken(req.headers.authorization);
    res.json({
      configured,
      envOverride: Boolean(envPass),
      authenticated,
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (getEnvPasscode()) {
      res.status(403).json({
        error: 'Admin passcode is managed via server environment configuration.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const claimed = db.transaction(() => {
      const existing = db.prepare('SELECT id FROM admin_credentials WHERE id = 1').get();
      if (existing) return false;
      const { salt, hash } = hashPassword(password);
      db.prepare(
        'INSERT INTO admin_credentials (id, salt, password_hash) VALUES (1, ?, ?)',
      ).run(salt, hash);
      return true;
    })();

    if (!claimed) {
      res.status(409).json({ error: 'Admin password has already been configured.' });
      return;
    }

    const token = issueSessionToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkLoginRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please try again later.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const envPass = getEnvPasscode();
    if (envPass) {
      if (!verifyEnvPasscode(password, envPass)) {
        res.status(401).json({ error: 'Invalid password.' });
        return;
      }
      loginAttempts.delete(ip);
      const token = issueSessionToken();
      res.json({ token });
      return;
    }

    const cred = db
      .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
      .get() as { salt: string; password_hash: string } | undefined;

    if (!cred) {
      res.status(409).json({ error: 'Owner password not configured yet.' });
      return;
    }

    if (!verifyPasswordAgainstScrypt(password, cred.salt, cred.password_hash)) {
      res.status(401).json({ error: 'Invalid password.' });
      return;
    }

    loginAttempts.delete(ip);
    const token = issueSessionToken();
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const tokenHash = hashToken(authHeader.slice('Bearer '.length).trim());
      db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    if (getEnvPasscode()) {
      res.status(400).json({
        error:
          'Password is controlled by the ADMIN_PASSCODE environment secret. Update it in Settings -> Secrets.',
      });
      return;
    }
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    const cred = db
      .prepare('SELECT salt, password_hash FROM admin_credentials WHERE id = 1')
      .get() as { salt: string; password_hash: string } | undefined;

    if (!cred || !verifyPasswordAgainstScrypt(currentPassword, cred.salt, cred.password_hash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const { salt, hash } = hashPassword(newPassword);
    db.prepare(
      "UPDATE admin_credentials SET salt = ?, password_hash = ?, updated_at = datetime('now') WHERE id = 1",
    ).run(salt, hash);

    res.json({ ok: true });
  });

  // ---------------- ADMIN PROTECTED DATA ROUTES ----------------

  app.get('/api/admin/projects', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ projects: rows.map(mapProjectRow), maxProjects: MAX_PROJECTS });
  });

  app.post('/api/admin/projects', requireAdmin, (req, res) => {
    const countRow = db
      .prepare('SELECT COUNT(*) as count FROM projects')
      .get() as { count: number };
    if (countRow.count >= MAX_PROJECTS) {
      res.status(400).json({
        error: `Maximum portfolio limit of ${MAX_PROJECTS} projects reached.`,
      });
      return;
    }

    const title_en = clampString(req.body?.title_en, 160);
    const title_ar = clampString(req.body?.title_ar, 160) || title_en;
    const category_en = clampString(req.body?.category_en, 100);
    const category_ar = clampString(req.body?.category_ar, 100) || category_en;
    const description_en = clampString(req.body?.description_en, 4000);
    const description_ar = clampString(req.body?.description_ar, 4000) || description_en;
    const cover_image = sanitizeImageSrc(req.body?.cover_image);
    const live_url = sanitizeUrl(req.body?.live_url, false);
    const is_published = req.body?.is_published === false ? 0 : 1;

    const rawGallery: unknown[] = Array.isArray(req.body?.gallery_images)
      ? req.body.gallery_images
      : [];
    const gallery_images = rawGallery
      .map((item) => sanitizeImageSrc(item))
      .filter(Boolean)
      .slice(0, 12);

    const rawTech: unknown[] = Array.isArray(req.body?.technologies)
      ? req.body.technologies
      : [];
    const technologies = rawTech
      .map((item) => clampString(item, 48))
      .filter(Boolean)
      .slice(0, 16);

    if (!title_en || !category_en || !description_en) {
      res.status(400).json({
        error: 'Title, category, and description are required.',
      });
      return;
    }

    let slug = slugify(title_en);
    const slugExists = db.prepare('SELECT id FROM projects WHERE slug = ?').get(slug);
    if (slugExists) {
      slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
    }

    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM projects')
      .get() as { max_order: number };

    const info = db
      .prepare(
        `INSERT INTO projects (
          slug, title_en, title_ar, category_en, category_ar,
          description_en, description_ar, cover_image, gallery_images,
          technologies, live_url, is_published, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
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
        maxOrderRow.max_order + 1,
      );

    const created = db
      .prepare('SELECT * FROM projects WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({ project: mapProjectRow(created) });
  });

  app.put('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const title_en = clampString(req.body?.title_en, 160);
    const title_ar = clampString(req.body?.title_ar, 160) || title_en;
    const category_en = clampString(req.body?.category_en, 100);
    const category_ar = clampString(req.body?.category_ar, 100) || category_en;
    const description_en = clampString(req.body?.description_en, 4000);
    const description_ar = clampString(req.body?.description_ar, 4000) || description_en;
    const cover_image = sanitizeImageSrc(req.body?.cover_image);
    const live_url = sanitizeUrl(req.body?.live_url, false);
    const is_published = req.body?.is_published === false ? 0 : 1;

    const rawGallery: unknown[] = Array.isArray(req.body?.gallery_images)
      ? req.body.gallery_images
      : [];
    const gallery_images = rawGallery
      .map((item) => sanitizeImageSrc(item))
      .filter(Boolean)
      .slice(0, 12);

    const rawTech: unknown[] = Array.isArray(req.body?.technologies)
      ? req.body.technologies
      : [];
    const technologies = rawTech
      .map((item) => clampString(item, 48))
      .filter(Boolean)
      .slice(0, 16);

    if (!title_en || !category_en || !description_en) {
      res.status(400).json({ error: 'Title, category, and description are required.' });
      return;
    }

    db.prepare(
      `UPDATE projects SET
        title_en = ?, title_ar = ?, category_en = ?, category_ar = ?,
        description_en = ?, description_ar = ?, cover_image = ?,
        gallery_images = ?, technologies = ?, live_url = ?,
        is_published = ?, updated_at = datetime('now')
      WHERE id = ?`,
    ).run(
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
    );

    const updated = db
      .prepare('SELECT * FROM projects WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ project: mapProjectRow(updated) });
  });

  app.patch('/api/admin/projects/reorder', requireAdmin, (req, res) => {
    const orderedIds: unknown[] = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds
      : [];
    const ids = orderedIds.filter(
      (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
    );

    const updateStmt = db.prepare('UPDATE projects SET sort_order = ? WHERE id = ?');
    const tx = db.transaction(() => {
      ids.forEach((id, index) => {
        updateStmt.run(index + 1, id);
      });
    });
    tx();

    const rows = db
      .prepare('SELECT * FROM projects ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ projects: rows.map(mapProjectRow) });
  });

  app.delete('/api/admin/projects/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM projects WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ---------------- ADMIN DESIGNS ROUTES ----------------

  app.get('/api/admin/designs', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM designs ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ designs: rows.map(mapDesignRow), maxDesigns: MAX_DESIGNS });
  });

  app.post('/api/admin/designs', requireAdmin, (req, res) => {
    const countRow = db
      .prepare('SELECT COUNT(*) as count FROM designs')
      .get() as { count: number };
    if (countRow.count >= MAX_DESIGNS) {
      res.status(400).json({
        error: `Maximum limit of ${MAX_DESIGNS} designs reached.`,
      });
      return;
    }

    const title_en = clampString(req.body?.title_en, 160);
    const title_ar = clampString(req.body?.title_ar, 160) || title_en;
    const category_en = clampString(req.body?.category_en, 100);
    const category_ar = clampString(req.body?.category_ar, 100) || category_en;
    const description_en = clampString(req.body?.description_en, 2000);
    const description_ar = clampString(req.body?.description_ar, 2000) || description_en;
    const image_url = sanitizeImageSrc(req.body?.image_url);
    const is_published = req.body?.is_published === false ? 0 : 1;

    const rawTools: unknown[] = Array.isArray(req.body?.tools) ? req.body.tools : [];
    const tools = rawTools
      .map((item) => clampString(item, 48))
      .filter(Boolean)
      .slice(0, 10);

    if (!title_en || !category_en || !image_url) {
      res.status(400).json({
        error: 'Title, category, and design image are required.',
      });
      return;
    }

    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM designs')
      .get() as { max_order: number };

    const info = db
      .prepare(
        `INSERT INTO designs (
          title_en, title_ar, category_en, category_ar,
          description_en, description_ar, image_url, tools,
          is_published, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        title_en,
        title_ar,
        category_en,
        category_ar,
        description_en,
        description_ar,
        image_url,
        JSON.stringify(tools),
        is_published,
        maxOrderRow.max_order + 1,
      );

    const created = db
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

    res.status(201).json({ design: mapDesignRow(created) });
  });

  app.put('/api/admin/designs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid design ID.' });
      return;
    }

    const existing = db.prepare('SELECT * FROM designs WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }

    const title_en = clampString(req.body?.title_en, 160);
    const title_ar = clampString(req.body?.title_ar, 160) || title_en;
    const category_en = clampString(req.body?.category_en, 100);
    const category_ar = clampString(req.body?.category_ar, 100) || category_en;
    const description_en = clampString(req.body?.description_en, 2000);
    const description_ar = clampString(req.body?.description_ar, 2000) || description_en;
    const image_url = sanitizeImageSrc(req.body?.image_url);
    const is_published = req.body?.is_published === false ? 0 : 1;

    const rawTools: unknown[] = Array.isArray(req.body?.tools) ? req.body.tools : [];
    const tools = rawTools
      .map((item) => clampString(item, 48))
      .filter(Boolean)
      .slice(0, 10);

    if (!title_en || !category_en || !image_url) {
      res.status(400).json({
        error: 'Title, category, and design image are required.',
      });
      return;
    }

    db.prepare(
      `UPDATE designs SET
        title_en = ?, title_ar = ?, category_en = ?, category_ar = ?,
        description_en = ?, description_ar = ?, image_url = ?,
        tools = ?, is_published = ?
      WHERE id = ?`,
    ).run(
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
    );

    const updated = db
      .prepare('SELECT * FROM designs WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ design: mapDesignRow(updated) });
  });

  app.patch('/api/admin/designs/reorder', requireAdmin, (req, res) => {
    const orderedIds: unknown[] = Array.isArray(req.body?.orderedIds)
      ? req.body.orderedIds
      : [];
    const ids = orderedIds.filter(
      (id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0,
    );

    const updateStmt = db.prepare('UPDATE designs SET sort_order = ? WHERE id = ?');
    db.transaction(() => {
      ids.forEach((id, index) => {
        updateStmt.run(index + 1, id);
      });
    })();

    const rows = db
      .prepare('SELECT * FROM designs ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ designs: rows.map(mapDesignRow) });
  });

  app.delete('/api/admin/designs/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid design ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM designs WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Design not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // ---------------- ADMIN TESTIMONIALS ROUTES ----------------

  app.get('/api/admin/testimonials', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM testimonials ORDER BY sort_order ASC, id ASC')
      .all() as Array<Record<string, unknown>>;
    res.json({ testimonials: rows.map(mapTestimonialRow) });
  });

  app.post('/api/admin/testimonials', requireAdmin, (req, res) => {
    const client_name_en = clampString(req.body?.client_name_en, 120);
    const client_name_ar = clampString(req.body?.client_name_ar, 120) || client_name_en;
    const role_en = clampString(req.body?.role_en, 120);
    const role_ar = clampString(req.body?.role_ar, 120) || role_en;
    const company_en = clampString(req.body?.company_en, 120);
    const company_ar = clampString(req.body?.company_ar, 120) || company_en;
    const project_name = clampString(req.body?.project_name, 80);
    const quote_en = clampString(req.body?.quote_en, 1500);
    const quote_ar = clampString(req.body?.quote_ar, 1500) || quote_en;
    const is_published = req.body?.is_published === false ? 0 : 1;

    if (!client_name_en || !quote_en) {
      res.status(400).json({ error: 'Client name and testimonial quote are required.' });
      return;
    }

    const maxOrderRow = db
      .prepare('SELECT COALESCE(MAX(sort_order), 0) as max_order FROM testimonials')
      .get() as { max_order: number };

    const info = db
      .prepare(
        `INSERT INTO testimonials (
          client_name_en, client_name_ar, role_en, role_ar,
          company_en, company_ar, project_name, quote_en, quote_ar,
          is_published, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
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
        maxOrderRow.max_order + 1,
      );

    const created = db
      .prepare('SELECT * FROM testimonials WHERE id = ?')
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;
    res.status(201).json({ testimonial: mapTestimonialRow(created) });
  });

  app.put('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM testimonials WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }

    const client_name_en = clampString(req.body?.client_name_en, 120);
    const client_name_ar = clampString(req.body?.client_name_ar, 120) || client_name_en;
    const role_en = clampString(req.body?.role_en, 120);
    const role_ar = clampString(req.body?.role_ar, 120) || role_en;
    const company_en = clampString(req.body?.company_en, 120);
    const company_ar = clampString(req.body?.company_ar, 120) || company_en;
    const project_name = clampString(req.body?.project_name, 80);
    const quote_en = clampString(req.body?.quote_en, 1500);
    const quote_ar = clampString(req.body?.quote_ar, 1500) || quote_en;
    const is_published = req.body?.is_published === false ? 0 : 1;

    if (!client_name_en || !quote_en) {
      res.status(400).json({ error: 'Client name and testimonial quote are required.' });
      return;
    }

    db.prepare(
      `UPDATE testimonials SET
        client_name_en = ?, client_name_ar = ?, role_en = ?, role_ar = ?,
        company_en = ?, company_ar = ?, project_name = ?, quote_en = ?, quote_ar = ?,
        is_published = ?
      WHERE id = ?`,
    ).run(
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
    );

    const updated = db
      .prepare('SELECT * FROM testimonials WHERE id = ?')
      .get(id) as Record<string, unknown>;
    res.json({ testimonial: mapTestimonialRow(updated) });
  });

  app.delete('/api/admin/testimonials/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    const info = db.prepare('DELETE FROM testimonials WHERE id = ?').run(id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Testimonial not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/upload',
    requireAdmin,
    (req, res, next) => {
      upload.single('image')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed' });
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

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const incoming = req.body?.settings;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid settings payload.' });
      return;
    }

    const currentRow = db
      .prepare('SELECT value FROM site_settings WHERE key = ?')
      .get('main') as { value: string } | undefined;
    const current: SiteSettings = currentRow
      ? { ...DEFAULT_SITE_SETTINGS, ...JSON.parse(currentRow.value) }
      : DEFAULT_SITE_SETTINGS;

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
      services_title_en: clampString(incoming.services_title_en, 160) || current.services_title_en,
      services_title_ar: clampString(incoming.services_title_ar, 160) || current.services_title_ar,
      services_subtitle_en: clampString(incoming.services_subtitle_en, 500),
      services_subtitle_ar: clampString(incoming.services_subtitle_ar, 500),
      services: Array.isArray(incoming.services)
        ? incoming.services.slice(0, 8).map((s: Record<string, unknown>, idx: number) => ({
            id: clampString(s?.id, 40) || `service-${idx}`,
            icon:
              ['globe', 'shopping-bag', 'smartphone', 'cpu', 'layers', 'sparkles'].includes(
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
      process_title_en: clampString(incoming.process_title_en, 160) || current.process_title_en,
      process_title_ar: clampString(incoming.process_title_ar, 160) || current.process_title_ar,
      process_subtitle_en: clampString(incoming.process_subtitle_en, 500),
      process_subtitle_ar: clampString(incoming.process_subtitle_ar, 500),
      process_steps: Array.isArray(incoming.process_steps)
        ? incoming.process_steps.slice(0, 6).map((p: Record<string, unknown>, idx: number) => ({
            id: clampString(p?.id, 40) || `step-${idx + 1}`,
            number: clampString(p?.number, 10) || String(idx + 1).padStart(2, '0'),
            title_en: clampString(p?.title_en, 120),
            title_ar: clampString(p?.title_ar, 120),
            description_en: clampString(p?.description_en, 500),
            description_ar: clampString(p?.description_ar, 500),
          }))
        : current.process_steps,
      contact_title_en: clampString(incoming.contact_title_en, 160) || current.contact_title_en,
      contact_title_ar: clampString(incoming.contact_title_ar, 160) || current.contact_title_ar,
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

    db.prepare(
      'INSERT INTO site_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ).run('main', JSON.stringify(merged));

    res.json({ settings: merged });
  });

  app.get('/api/admin/contacts', requireAdmin, (_req, res) => {
    const rows = db
      .prepare('SELECT * FROM contact_requests ORDER BY id DESC LIMIT 200')
      .all();
    res.json({ contacts: rows });
  });

  app.patch('/api/admin/contacts/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = clampString(req.body?.status, 20);
    if (!Number.isInteger(id) || id <= 0 || !['new', 'reviewed', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid contact request update.' });
      return;
    }
    const info = db
      .prepare('UPDATE contact_requests SET status = ? WHERE id = ?')
      .run(status, id);
    if (info.changes === 0) {
      res.status(404).json({ error: 'Contact request not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.delete('/api/admin/contacts/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid ID.' });
      return;
    }
    db.prepare('DELETE FROM contact_requests WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.get('/api/admin/analytics', requireAdmin, (_req, res) => {
    const pageViews = (
      db
        .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'page_view'")
        .get() as { c: number }
    ).c;

    const projectViews = (
      db
        .prepare("SELECT COUNT(*) as c FROM analytics_events WHERE event_type = 'project_view'")
        .get() as { c: number }
    ).c;

    const contactSubmissions = (
      db.prepare('SELECT COUNT(*) as c FROM contact_requests').get() as { c: number }
    ).c;

    const uniqueVisitors = (
      db
        .prepare(
          "SELECT COUNT(DISTINCT visitor_hash) as c FROM analytics_events WHERE visitor_hash != ''",
        )
        .get() as { c: number }
    ).c;

    const topProjectsRaw = db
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
      .all() as Array<{ target_id: string; title_en: string; title_ar: string; views: number }>;

    const dailyViews = db
      .prepare(
        `SELECT substr(created_at, 1, 10) as day, COUNT(*) as views
        FROM analytics_events
        WHERE event_type = 'page_view'
        GROUP BY day
        ORDER BY day DESC
        LIMIT 14`,
      )
      .all() as Array<{ day: string; views: number }>;

    res.json({
      totalPageViews: pageViews,
      totalProjectViews: projectViews,
      totalContactSubmissions: contactSubmissions,
      uniqueVisitors,
      topProjects: topProjectsRaw,
      dailyViews: dailyViews.reverse(),
    });
  });

  app.delete('/api/admin/analytics', requireAdmin, (_req, res) => {
    db.prepare('DELETE FROM analytics_events').run();
    res.json({ ok: true });
  });

  const sendProjectZip = (_req: Request, res: Response) => {
    try {
      const zipBuffer = createCleanProjectZip(process.cwd());
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="nexaura-portfolio-final.zip"',
      );
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.send(zipBuffer);
    } catch (err) {
      console.error('Project ZIP export failed:', err);
      res.status(500).json({ error: 'Failed to export project archive.' });
    }
  };

  app.get('/api/admin/export-project', requireAdmin, sendProjectZip);
  app.get('/api/admin/export-project/nexaura-portfolio-final.zip', requireAdmin, sendProjectZip);

  // ---------------- VETERINARY CARE PLATFORM ROUTES ----------------

  registerVetRoutes(app, {
    db,
    uploadsDir: UPLOADS_DIR,
    sessionTtlMs: SESSION_TTL_MS,
    verifyAdminSessionToken: verifySessionToken,
    verifyPasswordAgainstScrypt,
    verifyEnvPasscode,
    getEnvPasscode,
    hashPassword,
    hashToken,
    sanitizeImageSrc,
    clampString,
    checkLoginRateLimit,
  });

  // ---------------- FRONTEND STATIC / VITE MIDDLEWARE ----------------

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NEXAURA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start NEXAURA server:', err);
  process.exit(1);
});
