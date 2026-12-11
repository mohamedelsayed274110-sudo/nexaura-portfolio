import type { DesignItem, Project, SiteSettings, Testimonial } from '../types';

export const FALLBACK_SITE_SETTINGS: SiteSettings = {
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

export const FALLBACK_PROJECTS: Project[] = [
  {
    id: 1,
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
    is_published: true,
    sort_order: 1,
    created_at: '',
    updated_at: '',
  },
  {
    id: 2,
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
    gallery_images: ['/src/assets/images/project_luxa_cover_1796853823292.jpg'],
    technologies: ['E-commerce', 'UI/UX Design', 'Custom Systems'],
    live_url: '',
    is_published: true,
    sort_order: 2,
    created_at: '',
    updated_at: '',
  },
  {
    id: 3,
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
    is_published: true,
    sort_order: 3,
    created_at: '',
    updated_at: '',
  },
];

export const FALLBACK_DESIGNS: DesignItem[] = [
  {
    id: 1,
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
    is_published: true,
    sort_order: 1,
    created_at: '',
  },
  {
    id: 2,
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
    is_published: true,
    sort_order: 2,
    created_at: '',
  },
  {
    id: 3,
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
    is_published: true,
    sort_order: 3,
    created_at: '',
  },
  {
    id: 4,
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
    is_published: true,
    sort_order: 4,
    created_at: '',
  },
  {
    id: 5,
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
    is_published: true,
    sort_order: 5,
    created_at: '',
  },
  {
    id: 6,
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
    is_published: true,
    sort_order: 6,
    created_at: '',
  },
  {
    id: 7,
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
    is_published: true,
    sort_order: 7,
    created_at: '',
  },
];

export const FALLBACK_TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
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
    is_published: true,
    sort_order: 1,
    created_at: '',
  },
  {
    id: 2,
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
    is_published: true,
    sort_order: 2,
    created_at: '',
  },
  {
    id: 3,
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
    is_published: true,
    sort_order: 3,
    created_at: '',
  },
];


