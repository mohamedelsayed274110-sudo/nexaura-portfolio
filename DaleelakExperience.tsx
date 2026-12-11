import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  MapPin,
  Phone,
  Search,
  Star,
  X,
} from 'lucide-react';
import type { Language } from '../types';

interface DaleelakExperienceProps {
  initialLang: Language;
  onToggleLang: () => void;
  onBackToNexaura: () => void;
}

interface DirectoryListing {
  id: string;
  name_en: string;
  name_ar: string;
  category: 'dining' | 'medical' | 'tech' | 'retail';
  category_en: string;
  category_ar: string;
  city_en: string;
  city_ar: string;
  address_en: string;
  address_ar: string;
  description_en: string;
  description_ar: string;
  hours_en: string;
  hours_ar: string;
  phone: string;
  rating: number;
  accent: string;
  verified: boolean;
}

const LISTINGS: DirectoryListing[] = [
  {
    id: 'zamalek-atelier',
    name_en: 'Nile Terrace Bistro & Lounge',
    name_ar: 'بيسترو ولاونج تراس النيل',
    category: 'dining',
    category_en: 'Dining & Hospitality',
    category_ar: 'المطاعم والضيافة',
    city_en: 'Cairo',
    city_ar: 'القاهرة',
    address_en: '18 Hassan Sabry St, Zamalek, Cairo',
    address_ar: '18 شارع حسن صبري، الزمالك، القاهرة',
    description_en:
      'Contemporary Mediterranean dining overlooking the Nile with curated seasonal tasting menus and private terrace seating.',
    description_ar:
      'مطعم متوسطي عصري يطل على النيل مع قوائم تذوق موسمية وجلسات خاصة على التراس.',
    hours_en: 'Daily 12:00 PM – 1:00 AM',
    hours_ar: 'يومياً 12:00 ظهراً – 1:00 صباحاً',
    phone: '+20 2 2736 4810',
    rating: 4.9,
    accent: 'from-[#1E3A8A] to-[#2563EB]',
    verified: true,
  },
  {
    id: 'veridian-medical',
    name_en: 'Veridian Veterinary & Wellness Center',
    name_ar: 'مركز فيريديان للطب البيطري والعناية',
    category: 'medical',
    category_en: 'Medical & Clinics',
    category_ar: 'المراكز الطبية والعيادات',
    city_en: 'New Cairo',
    city_ar: 'القاهرة الجديدة',
    address_en: '42 Lake View Blvd, 5th Settlement',
    address_ar: '42 بوليفارد ليك فيو، التجمع الخامس',
    description_en:
      'Accredited specialist center offering preventive diagnostics, digital health records, and tele-consultations.',
    description_ar:
      'مركز متخصص معتمد يقدم الفحوصات الوقائية، والسجلات الصحية الرقمية، والاستشارات عن بُعد.',
    hours_en: 'Daily 8:00 AM – 11:00 PM',
    hours_ar: 'يومياً 8:00 صباحاً – 11:00 مساءً',
    phone: '+20 2 2618 4410',
    rating: 4.9,
    accent: 'from-[#0F766E] to-[#10B981]',
    verified: true,
  },
  {
    id: 'nexaura-studio',
    name_en: 'NEXAURA Engineering Hub',
    name_ar: 'مركز نيكسورا للهندسة الرقمية',
    category: 'tech',
    category_en: 'Technology & Agencies',
    category_ar: 'التكنولوجيا والشركات الرقمية',
    city_en: 'Cairo',
    city_ar: 'القاهرة',
    address_en: 'Smart Village Technology Park, Building B14',
    address_ar: 'القرية الذكية، مبنى B14، القاهرة',
    description_en:
      'Full-stack digital product studio building enterprise software systems, mobile applications, and modern web platforms.',
    description_ar:
      'استوديو هندسة منتجات رقمية متكاملة لبناء أنظمة الشركات وتطبيقات الهواتف ومنصات الويب الحديثة.',
    hours_en: 'Sun – Thu 9:00 AM – 6:00 PM',
    hours_ar: 'الأحد – الخميس 9:00 صباحاً – 6:00 مساءً',
    phone: '+20 100 555 0140',
    rating: 5.0,
    accent: 'from-[#1E293B] to-[#3B82F6]',
    verified: true,
  },
  {
    id: 'luxa-concept',
    name_en: 'LuXa Concept Boutique',
    name_ar: 'بوتيك لوكسا للتجارة الحديثة',
    category: 'retail',
    category_en: 'Retail & Shopping',
    category_ar: 'التجزئة والتسوق',
    city_en: 'Sheikh Zayed',
    city_ar: 'الشيخ زايد',
    address_en: 'Arkan Plaza, Gate 3, Sheikh Zayed',
    address_ar: 'أركان بلازا، بوابة 3، الشيخ زايد',
    description_en:
      'Modern lifestyle and curated commerce showroom combining digital ordering with rapid same-day concierge delivery.',
    description_ar:
      'معرض أسلوب حياة وتجارة حديثة يدمج الطلب الرقمي مع التوصيل الفوري في نفس اليوم.',
    hours_en: 'Daily 10:00 AM – 12:00 AM',
    hours_ar: 'يومياً 10:00 صباحاً – 12:00 منتصف الليل',
    phone: '+20 2 3850 9200',
    rating: 4.8,
    accent: 'from-[#B45309] to-[#F59E0B]',
    verified: true,
  },
  {
    id: 'alex-corniche-clinic',
    name_en: 'Corniche Specialist Polyclinic',
    name_ar: 'مجمع عيادات الكورنيش التخصصي',
    category: 'medical',
    category_en: 'Medical & Clinics',
    category_ar: 'المراكز الطبية والعيادات',
    city_en: 'Alexandria',
    city_ar: 'الإسكندرية',
    address_en: '210 El-Geish Rd, Stanley, Alexandria',
    address_ar: '210 طريق الجيش، ستانلي، الإسكندرية',
    description_en:
      'Multi-specialty outpatient clinic offering digital booking, laboratory diagnostics, and Arabic/English patient care.',
    description_ar:
      'عيادات خارجية متعددة التخصصات توفر الحجز الرقمي، والتحاليل المخبرية، ورعاية ثنائية اللغة.',
    hours_en: 'Sat – Thu 9:00 AM – 10:00 PM',
    hours_ar: 'السبت – الخميس 9:00 صباحاً – 10:00 مساءً',
    phone: '+20 3 542 1190',
    rating: 4.7,
    accent: 'from-[#0E7490] to-[#06B6D4]',
    verified: true,
  },
  {
    id: 'maadi-roastery',
    name_en: 'Degla Specialty Roastery & Workspace',
    name_ar: 'محمصة ومساحة عمل دجلة',
    category: 'dining',
    category_en: 'Dining & Hospitality',
    category_ar: 'المطاعم والضيافة',
    city_en: 'Cairo',
    city_ar: 'القاهرة',
    address_en: 'Road 233, Degla, Maadi, Cairo',
    address_ar: 'شارع 233، دجلة، المعادي، القاهرة',
    description_en:
      'Artisanal coffee house and quiet architectural coworking garden tailored for founders and remote engineering teams.',
    description_ar:
      'مقهى مختص وحديقة عمل هادئة مصممة لرواد الأعمال والفرق الهندسية.',
    hours_en: 'Daily 7:30 AM – 11:30 PM',
    hours_ar: 'يومياً 7:30 صباحاً – 11:30 مساءً',
    phone: '+20 2 2517 3080',
    rating: 4.8,
    accent: 'from-[#4338CA] to-[#6366F1]',
    verified: true,
  },
];

const COPY = {
  en: {
    brand: 'DALEELAK',
    tagline: 'Bilingual City & Business Guide',
    backNexaura: 'NEXAURA',
    externalLive: 'Live Cloud App',
    heroBadge: 'Arabic & English Smart Directory',
    heroTitle: 'Discover trusted places, clinics, and studios across Egypt',
    heroSubtitle:
      'Search verified businesses, healthcare centers, dining destinations, and technology partners with instant bilingual switching.',
    searchPlaceholder: 'Search places, specialties, or cities...',
    allCities: 'All Cities',
    categories: [
      { id: 'all', label: 'All Places', color: 'bg-[#1E293B] text-white' },
      { id: 'dining', label: 'Dining & Hospitality', color: 'bg-[#2563EB]/10 text-[#1D4ED8]' },
      { id: 'medical', label: 'Medical & Clinics', color: 'bg-[#0D9488]/10 text-[#0F766E]' },
      { id: 'tech', label: 'Technology', color: 'bg-[#4F46E5]/10 text-[#4338CA]' },
      { id: 'retail', label: 'Retail & Lifestyle', color: 'bg-[#D97706]/10 text-[#B45309]' },
    ],
    verified: 'Verified',
    openDetails: 'View Details',
    savedLabel: 'Saved',
    saveLabel: 'Save',
    noResults: 'No matching businesses found. Try clearing filters.',
    hours: 'Working Hours',
    address: 'Address',
    phone: 'Phone',
    close: 'Close',
    switchLang: 'العربية',
  },
  ar: {
    brand: 'دليلك',
    tagline: 'الدليل الذكي ثنائي اللغة للأعمال والخدمات',
    backNexaura: 'نيكسورا',
    externalLive: 'الرابط السحابي المباشر',
    heroBadge: 'منصة البحث المحلية بالعربية والإنجليزية',
    heroTitle: 'اكتشف أفضل الأماكن والعيادات والشركات الموثوقة في مصر',
    heroSubtitle:
      'ابحث بسهولة عن المطاعم، والمراكز الطبية، وشركات التكنولوجيا، والمتاجر مع تجربة ثنائية اللغة وسريعة.',
    searchPlaceholder: 'ابحث عن مكان أو تخصص أو مدينة...',
    allCities: 'جميع المدن',
    categories: [
      { id: 'all', label: 'الكل', color: 'bg-[#1E293B] text-white' },
      { id: 'dining', label: 'المطاعم والضيافة', color: 'bg-[#2563EB]/10 text-[#1D4ED8]' },
      { id: 'medical', label: 'المراكز الطبية', color: 'bg-[#0D9488]/10 text-[#0F766E]' },
      { id: 'tech', label: 'التكنولوجيا', color: 'bg-[#4F46E5]/10 text-[#4338CA]' },
      { id: 'retail', label: 'التجزئة والتسوق', color: 'bg-[#D97706]/10 text-[#B45309]' },
    ],
    verified: 'موثق',
    openDetails: 'عرض التفاصيل',
    savedLabel: 'محفوظ',
    saveLabel: 'حفظ',
    noResults: 'لا توجد نتائج مطابقة لبحثك حالياً.',
    hours: 'ساعات العمل',
    address: 'العنوان',
    phone: 'الهاتف',
    close: 'إغلاق',
    switchLang: 'English',
  },
};

export function DaleelakExperience({
  initialLang,
  onToggleLang,
  onBackToNexaura,
}: DaleelakExperienceProps) {
  const isAr = initialLang === 'ar';
  const copy = COPY[initialLang];
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [activeListing, setActiveListing] = useState<DirectoryListing | null>(null);

  const cities = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of LISTINGS) {
      if (!map.has(l.city_en)) {
        map.set(l.city_en, isAr ? l.city_ar : l.city_en);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [isAr]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LISTINGS.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedCity !== 'all' && item.city_en !== selectedCity) return false;
      if (!q) return true;
      return (
        item.name_en.toLowerCase().includes(q) ||
        item.name_ar.toLowerCase().includes(q) ||
        item.description_en.toLowerCase().includes(q) ||
        item.description_ar.toLowerCase().includes(q) ||
        item.city_en.toLowerCase().includes(q) ||
        item.city_ar.toLowerCase().includes(q)
      );
    });
  }, [search, selectedCategory, selectedCity]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      lang={initialLang}
      className="min-h-screen bg-[#F1F5F9] text-[#0F172A] flex flex-col"
    >
      {/* Top Multi-Tone Midnight Indigo Navigation */}
      <header className="sticky top-0 z-40 bg-[#0B132B]/95 backdrop-blur-md text-white border-b border-[#3B82F6]/25">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToNexaura}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
              <span>{copy.backNexaura}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2563EB] via-[#0EA5E9] to-[#F59E0B] text-white flex items-center justify-center shadow-sm">
                <Compass className="w-4 h-4" />
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-semibold tracking-wide">
                  {copy.brand}
                </span>
                <span className="hidden sm:block text-[10px] text-[#93C5FD]">
                  {copy.tagline}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleLang}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>{copy.switchLang}</span>
            </button>

            <a
              href="https://service-218549675609.europe-west2.run.app"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
            >
              <span className="hidden sm:inline">{copy.externalLive}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Rich Multi-Gradient Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B132B] via-[#172554] to-[#0F172A] text-white border-b border-[#F59E0B]/20">
        <div
          aria-hidden="true"
          className="absolute -top-28 -right-24 w-96 h-96 rounded-full bg-[#2563EB]/25 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[#F59E0B]/15 blur-3xl pointer-events-none"
        />

        <div className="relative max-w-[1220px] mx-auto px-4 sm:px-8 py-12 sm:py-16 space-y-6">
          <div className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold tracking-wider uppercase text-[#FBBF24]">
              {copy.heroBadge}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight text-balance">
              {copy.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {copy.heroSubtitle}
            </p>
          </div>

          {/* Search & City Bar */}
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 flex flex-col sm:flex-row gap-2.5 max-w-3xl shadow-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-300 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-white text-sm text-[#0F172A] placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="min-h-[44px] px-4 rounded-xl bg-[#0B132B] text-white border border-white/15 text-sm focus:outline-none sm:w-44"
            >
              <option value="all">{copy.allCities}</option>
              {cities.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Category Bar + Directory Grid */}
      <main className="flex-1 max-w-[1220px] w-full mx-auto px-4 sm:px-8 py-9 space-y-7">
        <div className="flex flex-wrap gap-2">
          {copy.categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'bg-white text-[#0F172A]/75 border border-slate-200 hover:border-[#2563EB]/40'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
            {copy.noResults}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const name = isAr ? item.name_ar : item.name_en;
              const cat = isAr ? item.category_ar : item.category_en;
              const city = isAr ? item.city_ar : item.city_en;
              const desc = isAr ? item.description_ar : item.description_en;
              const saved = savedIds.includes(item.id);

              return (
                <article
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-md hover:border-[#2563EB]/40 transition-all"
                >
                  <div>
                    {/* Multi-Color Gradient Card Accent Header */}
                    <div
                      className={`h-24 bg-gradient-to-r ${item.accent} p-4 flex items-start justify-between text-white`}
                    >
                      <span className="text-xs font-medium bg-black/25 backdrop-blur-sm px-2.5 py-1 rounded-lg">
                        {cat}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold bg-[#F59E0B] text-[#0B132B] px-2 py-0.5 rounded-md tabular-nums">
                        <Star className="w-3 h-3 fill-current" />
                        {item.rating.toFixed(1)}
                      </span>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {copy.verified} · {city}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold text-[#0F172A]">{name}</h2>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                        {desc}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveListing(item)}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      {copy.openDetails}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(item.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        saved
                          ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#B45309]'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:text-[#0F172A]'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                      <span>{saved ? copy.savedLabel : copy.saveLabel}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Detail Modal */}
      {activeListing && (
        <div
          className="fixed inset-0 z-50 bg-[#0B132B]/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200">
            <div
              className={`bg-gradient-to-r ${activeListing.accent} px-6 py-5 text-white flex items-center justify-between`}
            >
              <div>
                <p className="text-xs text-white/85">
                  {isAr ? activeListing.category_ar : activeListing.category_en}
                </p>
                <h3 className="text-xl font-semibold mt-0.5">
                  {isAr ? activeListing.name_ar : activeListing.name_en}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveListing(null)}
                aria-label={copy.close}
                className="min-h-[40px] min-w-[40px] rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <p className="text-slate-700 leading-relaxed">
                {isAr ? activeListing.description_ar : activeListing.description_en}
              </p>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <span>
                    <strong>{copy.address}:</strong>{' '}
                    {isAr ? activeListing.address_ar : activeListing.address_en}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#0D9488] shrink-0" />
                  <span>
                    <strong>{copy.hours}:</strong>{' '}
                    {isAr ? activeListing.hours_ar : activeListing.hours_en}
                  </span>
                </div>
                <div className="flex items-start gap-2 tabular-nums">
                  <Phone className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span>
                    <strong>{copy.phone}:</strong> {activeListing.phone}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
