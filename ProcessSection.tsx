import { motion } from 'motion/react';
import type { Language, SiteSettings } from '../types';

interface ProcessSectionProps {
  settings: SiteSettings;
  lang: Language;
}

export function ProcessSection({ settings, lang }: ProcessSectionProps) {
  const isAr = lang === 'ar';
  const title = isAr ? settings.process_title_ar : settings.process_title_en;
  const subtitle = isAr ? settings.process_subtitle_ar : settings.process_subtitle_en;

  return (
    <section id="process" className="bg-white/52 backdrop-blur-[1px] py-20 sm:py-24">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mb-14"
        >
          <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#101828] text-balance mb-4">
            {title}
          </h2>
          <p className="text-base text-[#101828]/70 leading-relaxed">{subtitle}</p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {settings.process_steps.map((step, idx) => {
            const stepTitle = isAr ? step.title_ar : step.title_en;
            const stepDesc = isAr ? step.description_ar : step.description_en;

            return (
              <motion.div
                key={step.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.06,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative rounded-2xl border border-[#101828]/10 bg-white/88 backdrop-blur-sm p-6 sm:p-7 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-[#101828]/8">
                    <span className="font-mono text-2xl font-medium text-[#3563E9] tabular-nums">
                      {step.number || String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="w-8 h-[1.5px] bg-[#3563E9]/35" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold text-[#101828] mb-3">
                    {stepTitle}
                  </h3>
                  <p className="text-sm text-[#101828]/70 leading-relaxed">
                    {stepDesc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
