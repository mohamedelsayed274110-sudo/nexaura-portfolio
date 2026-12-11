import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowUpRight, X } from 'lucide-react';
import type { Language, Project } from '../types';
import { UI_COPY } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';

interface ProjectDetailsPageProps {
  project: Project;
  lang: Language;
  onBack: () => void;
  onContactForSimilar: () => void;
  onOpenVet?: () => void;
  onOpenDaleelak?: () => void;
}

export function ProjectDetailsPage({
  project,
  lang,
  onBack,
  onContactForSimilar,
  onOpenVet,
  onOpenDaleelak,
}: ProjectDetailsPageProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].portfolio;
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const title = isAr ? project.title_ar : project.title_en;
  const category = isAr ? project.category_ar : project.category_en;
  const description = isAr ? project.description_ar : project.description_en;

  const gallery =
    project.gallery_images.length > 0
      ? project.gallery_images
      : project.cover_image
        ? [project.cover_image]
        : [];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [project.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxSrc(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <main className="bg-white/75 backdrop-blur-[1px] min-h-[80vh] py-12 sm:py-16">
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#101828]/75 hover:text-[#3563E9] transition-colors mb-8 cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{copy.backToPortfolio}</span>
        </button>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#101828]/10">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#3563E9] mb-2">
                {category}
              </p>
              <h1 className="text-3xl sm:text-5xl font-light tracking-tight text-[#101828] text-balance">
                {title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {project.slug === 'daleelak' && onOpenDaleelak && (
                <button
                  type="button"
                  onClick={onOpenDaleelak}
                  className="min-h-[44px] px-5 py-2.5 bg-[#0B132B] hover:bg-[#1E293B] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{isAr ? 'تجربة دليلك (عربي / إنجليزي)' : 'Interactive Bilingual Demo (EN/AR)'}</span>
                </button>
              )}
              {project.live_url &&
                (project.live_url.startsWith('/') ? (
                  <button
                    type="button"
                    onClick={() => onOpenVet?.()}
                    className="min-h-[44px] px-5 py-2.5 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{copy.visitLive}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                ) : (
                  <a
                    href={project.live_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-5 py-2.5 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <span>{copy.visitLive}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                ))}
              <button
                type="button"
                onClick={onContactForSimilar}
                className="min-h-[44px] px-5 py-2.5 border border-[#101828]/15 hover:border-[#3563E9] text-[#101828] hover:text-[#3563E9] text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {copy.discussSimilar}
              </button>
            </div>
          </div>

          {/* Primary Cover Showcase */}
          <div className="my-10 rounded-2xl overflow-hidden border border-[#101828]/10 bg-[#F3F5F8] aspect-[16/9]">
            <button
              type="button"
              onClick={() => project.cover_image && setLightboxSrc(project.cover_image)}
              className="w-full h-full block cursor-zoom-in"
            >
              <ResilientImage
                src={project.cover_image}
                alt={title}
                fallbackTitle={title}
                className="w-full h-full object-cover"
              />
            </button>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-6">
            <div className="lg:col-span-8 space-y-4">
              <h2 className="text-lg font-semibold text-[#101828]">{copy.overview}</h2>
              <p className="text-base text-[#101828]/80 leading-relaxed whitespace-pre-line">
                {description}
              </p>
            </div>

            <aside className="lg:col-span-4 space-y-6 rounded-2xl bg-[#F3F5F8] p-6 border border-[#101828]/8 h-fit">
              <div>
                <div className="text-xs font-medium text-[#101828]/55 mb-2">
                  {copy.technologies}
                </div>
                {project.technologies.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm font-medium text-[#101828]">
                    {project.technologies.map((tech, idx) => (
                      <span key={tech} className="inline-flex items-center gap-2.5">
                        {idx > 0 && (
                          <span aria-hidden="true" className="text-[#101828]/35">
                            ·
                          </span>
                        )}
                        <span>{tech}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-[#101828]/60">—</div>
                )}
              </div>

              {project.live_url && (
                <div className="pt-4 border-t border-[#101828]/10">
                  {project.live_url.startsWith('/') ? (
                    <button
                      type="button"
                      onClick={() => onOpenVet?.()}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3563E9] hover:underline break-all cursor-pointer"
                    >
                      <span>{project.live_url}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </button>
                  ) : (
                    <a
                      href={project.live_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3563E9] hover:underline break-all"
                    >
                      <span>{project.live_url}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </a>
                  )}
                </div>
              )}
            </aside>
          </div>

          {/* Gallery Images */}
          {gallery.length > 0 && (
            <div className="pt-10 border-t border-[#101828]/10 mt-6">
              <h2 className="text-lg font-semibold text-[#101828] mb-6">
                {copy.gallery}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {gallery.map((imgUrl, index) => (
                  <button
                    key={`${imgUrl}-${index}`}
                    type="button"
                    onClick={() => setLightboxSrc(imgUrl)}
                    className="group rounded-2xl overflow-hidden border border-[#101828]/10 bg-[#F3F5F8] aspect-[4/3] cursor-zoom-in"
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${title} — ${index + 1}`}
                      fallbackTitle={title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 bg-[#101828]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxSrc(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close lightbox"
            className="absolute top-5 end-5 min-h-[44px] min-w-[44px] rounded-full bg-white text-[#101828] flex items-center justify-center hover:bg-[#F3F5F8] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxSrc}
            alt={title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[88vh] rounded-xl object-contain"
          />
        </div>
      )}
    </main>
  );
}
