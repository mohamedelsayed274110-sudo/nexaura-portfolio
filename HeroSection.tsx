import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import type { Language, SiteSettings } from '../types';
import { UI_COPY } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  settings: SiteSettings;
  lang: Language;
  onNavigateSection: (sectionId: string) => void;
}

export function HeroSection({ settings, lang, onNavigateSection }: HeroSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang];

  const kicker = isAr ? settings.hero_kicker_ar : settings.hero_kicker_en;
  const title = isAr ? settings.hero_title_ar : settings.hero_title_en;
  const subtitle = isAr ? settings.hero_subtitle_ar : settings.hero_subtitle_en;
  const cta = isAr ? settings.hero_cta_ar : settings.hero_cta_en;

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-white/45 backdrop-blur-[1px] pt-14 pb-20 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28"
    >
      <div className="relative max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Typographic Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-center"
          >
            {kicker && (
              <p className="text-xs sm:text-sm font-medium text-[#3563E9] tracking-wide mb-4">
                {kicker}
              </p>
            )}

            <h1
              className="font-light tracking-tight text-[#101828] text-balance leading-[1.12] mb-6"
              style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.65rem)' }}
            >
              {title}
            </h1>

            <p className="text-base sm:text-lg text-[#101828]/70 leading-relaxed max-w-xl mb-8 font-normal">
              {subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigateSection('contact')}
                className="group min-h-[44px] px-6 py-3 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg transition-all duration-150 inline-flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3563E9]"
              >
                <span>{cta}</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateSection('portfolio')}
                className="min-h-[44px] px-5 py-3 text-sm font-medium text-[#101828] hover:text-[#3563E9] border border-[#101828]/15 hover:border-[#3563E9]/40 rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3563E9]"
              >
                {copy.hero.secondaryCta}
              </button>
            </div>
          </motion.div>

          {/* Right Visual Carrier */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex"
          >
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden border border-[#101828]/10 bg-[#F3F5F8]">
              <ResilientImage
                src={settings.hero_image}
                alt={settings.company_name || 'NEXAURA Studio'}
                fallbackTitle={settings.company_name}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
