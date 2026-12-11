import { motion } from 'motion/react';
import type { Language, SiteSettings } from '../types';
import { ResilientImage } from './ResilientImage';

interface AboutSectionProps {
  settings: SiteSettings;
  lang: Language;
}

export function AboutSection({ settings, lang }: AboutSectionProps) {
  const isAr = lang === 'ar';

  const title = isAr ? settings.about_title_ar : settings.about_title_en;
  const intro = isAr ? settings.about_intro_ar : settings.about_intro_en;
  const mission = isAr ? settings.about_mission_ar : settings.about_mission_en;

  return (
    <section
      id="about"
      className="bg-[#F3F5F8]/72 backdrop-blur-[2px] py-20 sm:py-24 border-y border-[#101828]/6"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex"
          >
            <div className="w-full aspect-[4/3] lg:aspect-auto lg:h-full min-h-[260px] rounded-2xl overflow-hidden border border-[#101828]/10 bg-white">
              <ResilientImage
                src={settings.about_image}
                alt={title}
                fallbackTitle={settings.company_name}
                className="w-full h-full object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-center"
          >
            <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#101828] text-balance mb-6">
              {title}
            </h2>

            <div className="space-y-5 text-base sm:text-lg text-[#101828]/80 leading-relaxed max-w-2xl">
              <p>{intro}</p>
              <p className="text-[#101828] font-medium">{mission}</p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
