import { useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Instagram, Mail, MapPin } from 'lucide-react';
import type { Language, SiteSettings } from '../types';
import { UI_COPY } from '../i18n/translations';
import { apiUrl } from '../lib/api';

interface ContactSectionProps {
  settings: SiteSettings;
  lang: Language;
}

export function ContactSection({ settings, lang }: ContactSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].contact;

  const title = isAr ? settings.contact_title_ar : settings.contact_title_en;
  const subtitle = isAr ? settings.contact_subtitle_ar : settings.contact_subtitle_en;
  const ctaText = isAr ? settings.customer_service_cta_ar : settings.customer_service_cta_en;
  const locationText = isAr ? settings.location_ar : settings.location_en;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState(copy.projectTypes[0]);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError(isAr ? 'يرجى إدخال الاسم الكامل.' : 'Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.',
      );
      return;
    }
    if (message.trim().length < 10) {
      setError(
        isAr
          ? 'يرجى كتابة نبذة لا تقل عن 10 أحرف حول مشروعك.'
          : 'Please include at least 10 characters describing your project.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(apiUrl('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          project_type: projectType,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Submission failed. Please try again.');
        return;
      }
      setSubmitted(true);
      setName('');
      setEmail('');
      setMessage('');
    } catch {
      setError(
        isAr
          ? 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.'
          : 'Network error. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const instagramHref =
    settings.instagram_url && settings.instagram_url.startsWith('http')
      ? settings.instagram_url
      : 'https://www.instagram.com/nexaaura5?dmpr=MXV1bHZhYmY2MXhlcA==';

  return (
    <section
      id="contact"
      className="bg-[#F3F5F8]/72 backdrop-blur-[2px] py-20 sm:py-24 border-t border-[#101828]/6"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Column: Customer Service & Instagram CTA */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 space-y-8"
          >
            <div>
              <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#101828] text-balance mb-4">
                {title}
              </h2>
              <p className="text-base text-[#101828]/75 leading-relaxed">{subtitle}</p>
            </div>

            <div className="rounded-2xl bg-white/92 backdrop-blur-sm border border-[#101828]/10 p-6 sm:p-7 space-y-5">
              <p className="text-sm text-[#101828]/80 leading-relaxed">{ctaText}</p>

              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] w-full px-5 py-3 rounded-xl bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium inline-flex items-center justify-between transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3563E9]"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Instagram className="w-4 h-4 shrink-0" />
                  <span>{copy.instagramBtn}</span>
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0" />
              </a>

              <div className="text-xs text-[#101828]/55">{copy.instagramSub}</div>
            </div>

            <div className="space-y-4 pt-2">
              {settings.contact_email && (
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[#3563E9] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-[#101828]/55">{copy.directEmail}</div>
                    <a
                      href={`mailto:${settings.contact_email}`}
                      className="text-sm font-medium text-[#101828] hover:text-[#3563E9] transition-colors"
                    >
                      {settings.contact_email}
                    </a>
                  </div>
                </div>
              )}

              {locationText && (
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#3563E9] mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs text-[#101828]/55">{copy.locationLabel}</div>
                    <div className="text-sm font-medium text-[#101828]">{locationText}</div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Right Column: Project Inquiry Form */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 bg-white/92 backdrop-blur-sm rounded-2xl border border-[#101828]/10 p-6 sm:p-9"
          >
            <h3 className="text-xl font-semibold text-[#101828] mb-6">
              {copy.formTitle}
            </h3>

            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#3563E9]/10 text-[#3563E9] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-lg font-semibold text-[#101828]">
                  {copy.successTitle}
                </h4>
                <p className="text-sm text-[#101828]/70 max-w-md mx-auto">
                  {copy.successBody}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="min-h-[42px] px-5 py-2 text-sm font-medium text-[#3563E9] border border-[#3563E9]/30 hover:bg-[#3563E9]/5 rounded-lg transition-colors cursor-pointer"
                  >
                    {copy.sendAnother}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium text-[#101828]/80 mb-2"
                    >
                      {copy.nameLabel}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={copy.namePlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#101828] bg-white border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9] transition-colors"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium text-[#101828]/80 mb-2"
                    >
                      {copy.emailLabel}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={copy.emailPlaceholder}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#101828] bg-white border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-project-type"
                    className="block text-xs font-medium text-[#101828]/80 mb-2"
                  >
                    {copy.projectTypeLabel}
                  </label>
                  <select
                    id="contact-project-type"
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[#101828] bg-white border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9] transition-colors"
                  >
                    {copy.projectTypes.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium text-[#101828]/80 mb-2"
                  >
                    {copy.messageLabel}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={copy.messagePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm text-[#101828] bg-white border border-[#101828]/15 rounded-lg focus:outline-none focus:border-[#3563E9] transition-colors resize-y"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-xs font-medium text-red-600">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[46px] px-6 py-3 bg-[#3563E9] hover:bg-[#2851CC] disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors duration-150 cursor-pointer"
                >
                  {submitting ? copy.submittingBtn : copy.submitBtn}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
