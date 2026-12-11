import type { Language } from '../types';

export const UI_COPY: Record<
  Language,
  {
    nav: {
      home: string;
      about: string;
      services: string;
      portfolio: string;
      process: string;
      contact: string;
      switchLang: string;
    };
    hero: {
      secondaryCta: string;
    };
    portfolio: {
      projectsTab: string;
      designsTab: string;
      allCategories: string;
      allDesignCategories: string;
      viewProject: string;
      visitLive: string;
      inspectDesign: string;
      backToPortfolio: string;
      technologies: string;
      designTools: string;
      gallery: string;
      overview: string;
      noProjects: string;
      noDesigns: string;
      discussSimilar: string;
      requestDesign: string;
      closePreview: string;
    };
    contact: {
      instagramBtn: string;
      instagramSub: string;
      directEmail: string;
      locationLabel: string;
      formTitle: string;
      nameLabel: string;
      namePlaceholder: string;
      emailLabel: string;
      emailPlaceholder: string;
      projectTypeLabel: string;
      projectTypes: string[];
      messageLabel: string;
      messagePlaceholder: string;
      submitBtn: string;
      submittingBtn: string;
      successTitle: string;
      successBody: string;
      sendAnother: string;
    };
    testimonials: {
      title: string;
      subtitle: string;
    };
    footer: {
      navigation: string;
      connect: string;
      rights: string;
      ownerAccess: string;
    };
    admin: {
      title: string;
      loginTitle: string;
      loginSubtitle: string;
      setupTitle: string;
      setupSubtitle: string;
      passwordLabel: string;
      confirmPasswordLabel: string;
      loginBtn: string;
      setupBtn: string;
      backToSite: string;
      logout: string;
      tabs: {
        projects: string;
        designs: string;
        testimonials: string;
        content: string;
        contacts: string;
        analytics: string;
        security: string;
      };
    };
  }
> = {
  en: {
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Services',
      portfolio: 'Portfolio',
      process: 'Process',
      contact: 'Contact Us',
      switchLang: 'العربية',
    },
    hero: {
      secondaryCta: 'Explore Work',
    },
    portfolio: {
      projectsTab: 'Projects',
      designsTab: 'Designs',
      allCategories: 'All Projects',
      allDesignCategories: 'All Designs',
      viewProject: 'View Case Details',
      visitLive: 'Visit Live Project',
      inspectDesign: 'Preview Design',
      backToPortfolio: 'Back to Portfolio',
      technologies: 'Technologies',
      designTools: 'Design Discipline & Tools',
      gallery: 'Project Gallery',
      overview: 'Project Overview',
      noProjects: 'No published projects match this category yet.',
      noDesigns: 'No published designs match this category yet.',
      discussSimilar: 'Discuss a Similar Project',
      requestDesign: 'Request Similar Design',
      closePreview: 'Close preview',
    },
    contact: {
      instagramBtn: 'Message Us on Instagram',
      instagramSub: 'Official Nexaura Instagram Account',
      directEmail: 'Direct Email',
      locationLabel: 'Studio',
      formTitle: 'Send a Project Inquiry',
      nameLabel: 'Full Name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email Address',
      emailPlaceholder: 'you@company.com',
      projectTypeLabel: 'Project Type',
      projectTypes: [
        'Website Design & Development',
        'E-commerce Development',
        'Mobile Application Development',
        'Custom Software & Systems',
        'UI/UX Design',
        'Ad & Campaign Design',
        'Social Media Creatives',
        'Digital Solutions',
      ],
      messageLabel: 'Project Details',
      messagePlaceholder: 'Tell us about your project goals, timeline, and scope...',
      submitBtn: 'Submit Inquiry',
      submittingBtn: 'Sending...',
      successTitle: 'Inquiry Received',
      successBody: 'Thank you for contacting Nexaura. Our team has received your project request.',
      sendAnother: 'Send Another Inquiry',
    },
    testimonials: {
      title: 'Client Testimonials',
      subtitle: 'Feedback from founders, medical directors, and brand leaders who partnered with Nexaura.',
    },
    footer: {
      navigation: 'Navigation',
      connect: 'Connect',
      rights: 'All rights reserved.',
      ownerAccess: 'Owner Dashboard',
    },
    admin: {
      title: 'Nexaura Owner Dashboard',
      loginTitle: 'Private Owner Access',
      loginSubtitle: 'Sign in with your administrator password to manage projects, site content, inquiries, and analytics.',
      setupTitle: 'First-Run Owner Password Setup',
      setupSubtitle: 'Create your private administrator password to lock and access the Nexaura owner dashboard.',
      passwordLabel: 'Password',
      confirmPasswordLabel: 'Confirm Password',
      loginBtn: 'Sign In',
      setupBtn: 'Save Password & Enter Dashboard',
      backToSite: 'Return to Website',
      logout: 'Sign Out',
      tabs: {
        projects: 'Portfolio Projects',
        designs: 'Portfolio Designs',
        testimonials: 'Client Testimonials',
        content: 'Website Content',
        contacts: 'Contact Requests',
        analytics: 'Analytics',
        security: 'Security',
      },
    },
  },
  ar: {
    nav: {
      home: 'الرئيسية',
      about: 'عن الشركة',
      services: 'خدماتنا',
      portfolio: 'أعمالنا',
      process: 'منهجيتنا',
      contact: 'تواصل معنا',
      switchLang: 'English',
    },
    hero: {
      secondaryCta: 'استكشف أعمالنا',
    },
    portfolio: {
      projectsTab: 'المشاريع',
      designsTab: 'تصاميم',
      allCategories: 'جميع المشاريع',
      allDesignCategories: 'جميع التصاميم',
      viewProject: 'عرض تفاصيل المشروع',
      visitLive: 'زيارة المشروع المباشر',
      inspectDesign: 'معاينة التصميم',
      backToPortfolio: 'العودة إلى الأعمال',
      technologies: 'التقنيات المستخدمة',
      designTools: 'الأدوات والتخصص',
      gallery: 'معرض الصور',
      overview: 'نظرة عامة على المشروع',
      noProjects: 'لا توجد مشاريع منشورة في هذا التصنيف حالياً.',
      noDesigns: 'لا توجد تصاميم منشورة في هذا التصنيف حالياً.',
      discussSimilar: 'اطلب مشروعاً مشابهاً',
      requestDesign: 'اطلب تصميماً مشابهاً',
      closePreview: 'إغلاق المعاينة',
    },
    contact: {
      instagramBtn: 'تواصل معنا عبر إنستغرام',
      instagramSub: 'الحساب الرسمي لشركة نيكسورا على إنستغرام',
      directEmail: 'البريد الإلكتروني المباشر',
      locationLabel: 'الاستوديو',
      formTitle: 'أرسل استفسار مشروعك',
      nameLabel: 'الاسم الكامل',
      namePlaceholder: 'اكتب اسمك',
      emailLabel: 'البريد الإلكتروني',
      emailPlaceholder: 'you@company.com',
      projectTypeLabel: 'نوع المشروع',
      projectTypes: [
        'تصميم وتطوير المواقع الإلكترونية',
        'تطوير المتاجر الإلكترونية',
        'تطوير تطبيقات الهواتف الذكية',
        'الأنظمة والبرمجيات المخصصة',
        'تصميم واجهات وتجربة المستخدم',
        'تصميم الإعلانات والحملات الدعائية',
        'تصاميم السوشيال ميديا',
        'الحلول الرقمية المتكاملة',
      ],
      messageLabel: 'تفاصيل المشروع',
      messagePlaceholder: 'حدثنا عن فكرة مشروعك وأهدافك والجدول الزمني المطلوب...',
      submitBtn: 'إرسال الطلب',
      submittingBtn: 'جاري الإرسال...',
      successTitle: 'تم استلام طلبك بنجاح',
      successBody: 'شكراً لتواصلك مع نيكسورا. استلم فريقنا تفاصيل مشروعك وسيتواصل معك قريباً.',
      sendAnother: 'إرسال استفسار آخر',
    },
    testimonials: {
      title: 'آراء العملاء',
      subtitle: 'شهادات مؤسسي المنصات ومديري العلامات التجارية الذين تعاونوا مع نيكسورا.',
    },
    footer: {
      navigation: 'التنقل',
      connect: 'التواصل',
      rights: 'جميع الحقوق محفوظة.',
      ownerAccess: 'لوحة تحكم المالك',
    },
    admin: {
      title: 'لوحة تحكم نيكسورا الخاصة',
      loginTitle: 'دخول المالك الخاص',
      loginSubtitle: 'سجل الدخول بكلمة مرور الإدارة لإدارة المشاريع ومحتوى الموقع وطلبات التواصل والتحليلات.',
      setupTitle: 'إعداد كلمة مرور المالك لأول مرة',
      setupSubtitle: 'قم بتعيين كلمة مرور الإدارة الخاصة لحماية لوحة تحكم نيكسورا والوصول إليها.',
      passwordLabel: 'كلمة المرور',
      confirmPasswordLabel: 'تأكيد كلمة المرور',
      loginBtn: 'تسجيل الدخول',
      setupBtn: 'حفظ كلمة المرور والدخول للوحة التحكم',
      backToSite: 'العودة إلى الموقع',
      logout: 'تسجيل الخروج',
      tabs: {
        projects: 'مشاريع المعرض',
        designs: 'التصاميم',
        testimonials: 'آراء العملاء',
        content: 'محتوى الموقع',
        contacts: 'طلبات التواصل',
        analytics: 'التحليلات',
        security: 'الأمان',
      },
    },
  },
};
