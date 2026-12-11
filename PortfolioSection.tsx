import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Layers,
  Maximize2,
  Palette,
  X,
} from 'lucide-react';
import type { DesignItem, Language, Project, SiteSettings } from '../types';
import { UI_COPY } from '../i18n/translations';
import { ResilientImage } from './ResilientImage';

interface PortfolioSectionProps {
  settings: SiteSettings;
  projects: Project[];
  designs: DesignItem[];
  lang: Language;
  onSelectProject: (project: Project) => void;
  onOpenVet?: () => void;
  onContactForDesign?: () => void;
}

type PortfolioView = 'projects' | 'designs';

export function PortfolioSection({
  settings,
  projects,
  designs,
  lang,
  onSelectProject,
  onOpenVet,
  onContactForDesign,
}: PortfolioSectionProps) {
  const isAr = lang === 'ar';
  const copy = UI_COPY[lang].portfolio;

  const [activeView, setActiveView] = useState<PortfolioView>('projects');
  const [selectedProjectCategory, setSelectedProjectCategory] = useState<string>('__all__');
  const [selectedDesignCategory, setSelectedDesignCategory] = useState<string>('__all__');
  const [lightboxDesignId, setLightboxDesignId] = useState<number | null>(null);

  const title = isAr ? settings.portfolio_title_ar : settings.portfolio_title_en;
  const subtitle = isAr ? settings.portfolio_subtitle_ar : settings.portfolio_subtitle_en;

  const projectCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      const cat = isAr ? p.category_ar : p.category_en;
      if (cat && !map.has(p.category_en)) {
        map.set(p.category_en, cat);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [projects, isAr]);

  const designCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of designs) {
      const cat = isAr ? d.category_ar : d.category_en;
      if (cat && !map.has(d.category_en)) {
        map.set(d.category_en, cat);
      }
    }
    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [designs, isAr]);

  const filteredProjects = useMemo(() => {
    if (selectedProjectCategory === '__all__') return projects;
    return projects.filter((p) => p.category_en === selectedProjectCategory);
  }, [projects, selectedProjectCategory]);

  const filteredDesigns = useMemo(() => {
    if (selectedDesignCategory === '__all__') return designs;
    return designs.filter((d) => d.category_en === selectedDesignCategory);
  }, [designs, selectedDesignCategory]);

  const activeLightboxIndex = useMemo(() => {
    if (lightboxDesignId === null) return -1;
    return filteredDesigns.findIndex((d) => d.id === lightboxDesignId);
  }, [filteredDesigns, lightboxDesignId]);

  const activeLightboxDesign =
    activeLightboxIndex >= 0 ? filteredDesigns[activeLightboxIndex] : null;

  useEffect(() => {
    if (lightboxDesignId === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxDesignId(null);
      } else if (e.key === 'ArrowRight' && filteredDesigns.length > 1) {
        const nextIdx = (activeLightboxIndex + 1) % filteredDesigns.length;
        setLightboxDesignId(filteredDesigns[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && filteredDesigns.length > 1) {
        const prevIdx =
          (activeLightboxIndex - 1 + filteredDesigns.length) % filteredDesigns.length;
        setLightboxDesignId(filteredDesigns[prevIdx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxDesignId, activeLightboxIndex, filteredDesigns]);

  const handleStepLightbox = (dir: -1 | 1) => {
    if (filteredDesigns.length <= 1 || activeLightboxIndex < 0) return;
    const nextIdx =
      (activeLightboxIndex + dir + filteredDesigns.length) % filteredDesigns.length;
    setLightboxDesignId(filteredDesigns[nextIdx].id);
  };

  return (
    <section
      id="portfolio"
      className="bg-[#F3F5F8]/72 backdrop-blur-[2px] py-20 sm:py-24 border-y border-[#101828]/6"
    >
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Header + Primary Projects / Designs Mode Toggle */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-xl"
          >
            <h2 className="text-2xl sm:text-4xl font-light tracking-tight text-[#101828] text-balance mb-3">
              {title}
            </h2>
            <p className="text-base text-[#101828]/70 leading-relaxed">{subtitle}</p>
          </motion.div>

          <div
            role="tablist"
            aria-label={title}
            className="inline-flex items-center gap-1.5 p-1.5 bg-white border border-[#101828]/12 rounded-xl w-fit shadow-[0_6px_20px_-14px_rgba(16,24,40,0.2)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'projects'}
              onClick={() => setActiveView('projects')}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'projects'
                  ? 'bg-[#3563E9] text-white'
                  : 'text-[#101828]/75 hover:text-[#101828]'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>{copy.projectsTab}</span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  activeView === 'projects' ? 'text-white/80' : 'text-[#101828]/45'
                }`}
              >
                {projects.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'designs'}
              onClick={() => setActiveView('designs')}
              className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'designs'
                  ? 'bg-[#3563E9] text-white'
                  : 'text-[#101828]/75 hover:text-[#101828]'
              }`}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>{copy.designsTab}</span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  activeView === 'designs' ? 'text-white/80' : 'text-[#101828]/45'
                }`}
              >
                {designs.length}
              </span>
            </button>
          </div>
        </div>

        {/* Category Filter Bar for Active Tab */}
        {activeView === 'projects' && projectCategories.length > 1 && (
          <div className="mb-10 flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#101828]/10 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setSelectedProjectCategory('__all__')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedProjectCategory === '__all__'
                  ? 'bg-[#101828] text-white'
                  : 'text-[#101828]/70 hover:text-[#101828]'
              }`}
            >
              {copy.allCategories}
            </button>
            {projectCategories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedProjectCategory(cat.key)}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedProjectCategory === cat.key
                    ? 'bg-[#101828] text-white'
                    : 'text-[#101828]/70 hover:text-[#101828]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {activeView === 'designs' && designCategories.length > 1 && (
          <div className="mb-10 flex flex-wrap items-center gap-1.5 p-1 bg-white border border-[#101828]/10 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setSelectedDesignCategory('__all__')}
              className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedDesignCategory === '__all__'
                  ? 'bg-[#101828] text-white'
                  : 'text-[#101828]/70 hover:text-[#101828]'
              }`}
            >
              {copy.allDesignCategories}
            </button>
            {designCategories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedDesignCategory(cat.key)}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDesignCategory === cat.key
                    ? 'bg-[#101828] text-white'
                    : 'text-[#101828]/70 hover:text-[#101828]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}

        {/* ---------------- PROJECTS GRID ---------------- */}
        {activeView === 'projects' &&
          (filteredProjects.length === 0 ? (
            <div className="bg-white border border-[#101828]/10 rounded-2xl p-12 text-center text-sm text-[#101828]/65">
              {copy.noProjects}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {filteredProjects.map((project, idx) => {
                const pTitle = isAr ? project.title_ar : project.title_en;
                const pCat = isAr ? project.category_ar : project.category_en;
                const pDesc = isAr ? project.description_ar : project.description_en;

                return (
                  <motion.article
                    key={project.id}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(idx * 0.05, 0.25),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group bg-white/92 backdrop-blur-sm rounded-2xl border border-[#101828]/10 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#3563E9]/40 hover:shadow-[0_14px_34px_-16px_rgba(16,24,40,0.14)]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectProject(project)}
                      className="block w-full aspect-[4/3] overflow-hidden bg-[#F3F5F8] text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3563E9]"
                    >
                      <ResilientImage
                        src={project.cover_image}
                        alt={pTitle}
                        fallbackTitle={pTitle}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                    </button>

                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#101828]/55 mb-2.5">
                        <span className="text-[#3563E9] font-medium">{pCat}</span>
                        {project.technologies.slice(0, 2).map((tech) => (
                          <span key={tech} className="inline-flex items-center gap-2">
                            <span aria-hidden="true">·</span>
                            <span>{tech}</span>
                          </span>
                        ))}
                      </div>

                      <h3 className="text-xl font-semibold text-[#101828] mb-2.5 group-hover:text-[#3563E9] transition-colors">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="text-start cursor-pointer"
                        >
                          {pTitle}
                        </button>
                      </h3>

                      <p className="text-sm text-[#101828]/70 leading-relaxed line-clamp-3 mb-6 flex-1">
                        {pDesc}
                      </p>

                      <div className="pt-4 border-t border-[#101828]/8 flex items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => onSelectProject(project)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#101828] hover:text-[#3563E9] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>{copy.viewProject}</span>
                          <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                        </button>

                        {project.live_url &&
                          (project.live_url.startsWith('/') ? (
                            <button
                              type="button"
                              onClick={() => onOpenVet?.()}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#3563E9] hover:underline whitespace-nowrap cursor-pointer"
                            >
                              <span>{copy.visitLive}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <a
                              href={project.live_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#3563E9] hover:underline whitespace-nowrap"
                            >
                              <span>{copy.visitLive}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          ))}
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ))}

        {/* ---------------- DESIGNS GALLERY GRID ---------------- */}
        {activeView === 'designs' &&
          (filteredDesigns.length === 0 ? (
            <div className="bg-white border border-[#101828]/10 rounded-2xl p-12 text-center text-sm text-[#101828]/65">
              {copy.noDesigns}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {filteredDesigns.map((design, idx) => {
                const dTitle = isAr ? design.title_ar : design.title_en;
                const dCat = isAr ? design.category_ar : design.category_en;
                const dDesc = isAr ? design.description_ar : design.description_en;

                return (
                  <motion.article
                    key={design.id}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: Math.min(idx * 0.05, 0.25),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="group bg-white/95 backdrop-blur-sm rounded-2xl border border-[#101828]/10 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-1 hover:border-[#3563E9]/40 hover:shadow-[0_16px_36px_-16px_rgba(16,24,40,0.16)]"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxDesignId(design.id)}
                      className="relative block w-full aspect-[4/3] overflow-hidden bg-[#101828] text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3563E9]"
                    >
                      <ResilientImage
                        src={design.image_url}
                        alt={dTitle}
                        fallbackTitle={dTitle}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3 end-3 w-9 h-9 rounded-full bg-[#101828]/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 backdrop-blur-sm"
                      >
                        <Maximize2 className="w-4 h-4" />
                      </span>
                    </button>

                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#101828]/55 mb-2.5">
                        <span className="text-[#3563E9] font-medium">{dCat}</span>
                        {design.tools.slice(0, 3).map((tool) => (
                          <span key={tool} className="inline-flex items-center gap-2">
                            <span aria-hidden="true">·</span>
                            <span>{tool}</span>
                          </span>
                        ))}
                      </div>

                      <h3 className="text-xl font-semibold text-[#101828] mb-2 group-hover:text-[#3563E9] transition-colors">
                        <button
                          type="button"
                          onClick={() => setLightboxDesignId(design.id)}
                          className="text-start cursor-pointer"
                        >
                          {dTitle}
                        </button>
                      </h3>

                      {dDesc && (
                        <p className="text-sm text-[#101828]/70 leading-relaxed line-clamp-2 mb-5 flex-1">
                          {dDesc}
                        </p>
                      )}

                      <div className="pt-4 border-t border-[#101828]/8 flex items-center justify-between gap-4 mt-auto">
                        <button
                          type="button"
                          onClick={() => setLightboxDesignId(design.id)}
                          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#101828] hover:text-[#3563E9] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <span>{copy.inspectDesign}</span>
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>

                        <span className="font-mono text-xs text-[#101828]/45 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          ))}
      </div>

      {/* ---------------- FULL-SCREEN DESIGN LIGHTBOX MODAL ---------------- */}
      {activeLightboxDesign && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? activeLightboxDesign.title_ar : activeLightboxDesign.title_en}
          onClick={() => setLightboxDesignId(null)}
          className="fixed inset-0 z-50 bg-[#0B1220]/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[1160px] bg-white rounded-2xl border border-[#101828]/15 overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 max-h-[90vh]"
          >
            <button
              type="button"
              onClick={() => setLightboxDesignId(null)}
              aria-label={copy.closePreview}
              className="absolute top-3.5 end-3.5 z-20 w-10 h-10 rounded-full bg-[#101828]/85 hover:bg-[#101828] text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Media Viewport */}
            <div className="lg:col-span-8 bg-[#0E1626] relative flex items-center justify-center min-h-[280px] sm:min-h-[420px] max-h-[60vh] lg:max-h-[85vh] overflow-hidden">
              <ResilientImage
                src={activeLightboxDesign.image_url}
                alt={
                  isAr ? activeLightboxDesign.title_ar : activeLightboxDesign.title_en
                }
                fallbackTitle={
                  isAr ? activeLightboxDesign.title_ar : activeLightboxDesign.title_en
                }
                className="w-full h-full object-contain max-h-[60vh] lg:max-h-[85vh]"
              />

              {filteredDesigns.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => handleStepLightbox(-1)}
                    aria-label="Previous design"
                    className="absolute start-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#101828]/75 hover:bg-[#3563E9] text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepLightbox(1)}
                    aria-label="Next design"
                    className="absolute end-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#101828]/75 hover:bg-[#3563E9] text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5 rtl:rotate-180" />
                  </button>
                </>
              )}
            </div>

            {/* Design Metadata Panel */}
            <div className="lg:col-span-4 p-6 sm:p-8 flex flex-col justify-between bg-white overflow-y-auto">
              <div>
                <div className="flex items-center justify-between text-xs text-[#101828]/55 mb-3 pe-8">
                  <span className="text-[#3563E9] font-medium">
                    {isAr
                      ? activeLightboxDesign.category_ar
                      : activeLightboxDesign.category_en}
                  </span>
                  <span className="font-mono tabular-nums">
                    {String(activeLightboxIndex + 1).padStart(2, '0')} /{' '}
                    {String(filteredDesigns.length).padStart(2, '0')}
                  </span>
                </div>

                <h3 className="text-2xl font-semibold text-[#101828] mb-3 leading-snug">
                  {isAr
                    ? activeLightboxDesign.title_ar
                    : activeLightboxDesign.title_en}
                </h3>

                <p className="text-sm text-[#101828]/75 leading-relaxed mb-6">
                  {isAr
                    ? activeLightboxDesign.description_ar
                    : activeLightboxDesign.description_en}
                </p>

                {activeLightboxDesign.tools.length > 0 && (
                  <div className="pt-4 border-t border-[#101828]/10">
                    <div className="text-xs font-medium text-[#101828]/55 mb-2">
                      {copy.designTools}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#101828]">
                      {activeLightboxDesign.tools.map((tool, i) => (
                        <span key={tool} className="inline-flex items-center gap-2 font-medium">
                          {i > 0 && (
                            <span aria-hidden="true" className="text-[#101828]/35">
                              ·
                            </span>
                          )}
                          <span>{tool}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-[#101828]/10">
                <button
                  type="button"
                  onClick={() => {
                    setLightboxDesignId(null);
                    onContactForDesign?.();
                  }}
                  className="w-full min-h-[44px] px-5 py-2.5 bg-[#3563E9] hover:bg-[#2851CC] text-white text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>{copy.requestDesign}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
