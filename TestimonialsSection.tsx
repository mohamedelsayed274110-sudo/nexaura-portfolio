import { motion } from 'motion/react';
import { Quote } from 'lucide-react';
import type { Language, Testimonial } from '../types';
import { UI_COPY } from '../i18n/translations';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
  lang: Language;
}

export function TestimonialsSection({ testimonials, lang }: TestimonialsSectionProps) {
  if (!testimonials || testimonials.length === 0) {
    return null;
  }

  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].testimonials;

  return (
    <section
      id="testimonials"
      className="bg-[#F3F5F8]/62 backdrop-blur-[1px] py-20 sm:py-24 border-t border-[#101828]/6"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mb-14"
        >
          <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#101828] text-balance mb-4">
            {copy.title}
          </h2>
          <p className="text-base text-[#101828]/70 leading-relaxed">{copy.subtitle}</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((item, idx) => {
            const clientName = isAr ? item.client_name_ar : item.client_name_en;
            const role = isAr ? item.role_ar : item.role_en;
            const company = isAr ? item.company_ar : item.company_en;
            const quote = isAr ? item.quote_ar : item.quote_en;

            return (
              <motion.blockquote
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.45,
                  delay: Math.min(idx * 0.06, 0.25),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="rounded-2xl border border-[#101828]/10 bg-white/92 backdrop-blur-sm p-7 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:border-[#3563E9]/35 hover:shadow-[0_12px_30px_-14px_rgba(16,24,40,0.12)]"
              >
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#3563E9]/10 text-[#3563E9] flex items-center justify-center mb-5">
                    <Quote className="w-4 h-4" />
                  </div>
                  <p className="text-sm text-[#101828]/82 leading-relaxed">
                    {quote}
                  </p>
                </div>

                <footer className="mt-6 pt-5 border-t border-[#101828]/8">
                  <div className="text-sm font-semibold text-[#101828]">{clientName}</div>
                  <div className="mt-1 text-xs text-[#101828]/62 leading-relaxed">
                    <span>{role}</span>
                    {company ? <span> · {company}</span> : null}
                    {item.project_name ? (
                      <span className="text-[#3563E9] font-medium">
                        {' '}
                        · {item.project_name}
                      </span>
                    ) : null}
                  </div>
                </footer>
              </motion.blockquote>
            );
          })}
        </div>
      </div>
    </section>
  );
}
