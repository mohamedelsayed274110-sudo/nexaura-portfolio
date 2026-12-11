import { motion } from 'motion/react';
import {
  Globe,
  ShoppingBag,
  Smartphone,
  Cpu,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { Language, ServiceItem, SiteSettings } from '../types';

interface ServicesSectionProps {
  settings: SiteSettings;
  lang: Language;
}

function ServiceIcon({ icon }: { icon: ServiceItem['icon'] }) {
  const cls = 'w-5 h-5';
  switch (icon) {
    case 'globe':
      return <Globe className={cls} />;
    case 'shopping-bag':
      return <ShoppingBag className={cls} />;
    case 'smartphone':
      return <Smartphone className={cls} />;
    case 'cpu':
      return <Cpu className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'sparkles':
    default:
      return <Sparkles className={cls} />;
  }
}

export function ServicesSection({ settings, lang }: ServicesSectionProps) {
  const isAr = lang === 'ar';
  const title = isAr ? settings.services_title_ar : settings.services_title_en;
  const subtitle = isAr ? settings.services_subtitle_ar : settings.services_subtitle_en;

  return (
    <section id="services" className="bg-white/52 backdrop-blur-[1px] py-20 sm:py-24">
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {settings.services.map((service, idx) => {
            const sTitle = isAr ? service.title_ar : service.title_en;
            const sDesc = isAr ? service.description_ar : service.description_en;
            const num = String(idx + 1).padStart(2, '0');

            return (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(idx * 0.05, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="group rounded-2xl border border-[#101828]/10 bg-white/90 backdrop-blur-sm p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#3563E9]/40 hover:shadow-[0_12px_30px_-14px_rgba(16,24,40,0.12)]"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="w-11 h-11 rounded-xl bg-[#F3F5F8] text-[#101828] group-hover:bg-[#3563E9] group-hover:text-white transition-colors duration-200 flex items-center justify-center">
                    <ServiceIcon icon={service.icon} />
                  </div>
                  <span className="font-mono text-xs text-[#101828]/40 tabular-nums">
                    {num}
                  </span>
                </div>

                <h3 className="text-lg font-semibold text-[#101828] mb-3 group-hover:text-[#3563E9] transition-colors duration-200">
                  {sTitle}
                </h3>

                <p className="text-sm text-[#101828]/70 leading-relaxed">{sDesc}</p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
