import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import type {
  DesignItem,
  Language,
  Project,
  SiteSettings,
  Testimonial,
} from './types';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { ProjectDetailsPage } from './components/ProjectDetailsPage';
import { AdminDashboard } from './components/AdminDashboard';
import { Blue3DBackground } from './components/Blue3DBackground';
import { VetPlatform } from './components/vet/VetPlatform';
import { DaleelakExperience } from './components/DaleelakExperience';
import { apiUrl } from './lib/api';
import {
  FALLBACK_DESIGNS,
  FALLBACK_PROJECTS,
  FALLBACK_SITE_SETTINGS,
  FALLBACK_TESTIMONIALS,
} from './data/fallbackData';

type ActiveRoute =
  | { view: 'home' }
  | { view: 'project'; slug: string }
  | { view: 'admin' }
  | { view: 'vet' }
  | { view: 'daleelak' };

function parseLocationRoute(): ActiveRoute {
  const pathname = window.location.pathname;
  if (pathname === '/admin') return { view: 'admin' };
  if (pathname === '/vet' || pathname === '/veterinary') return { view: 'vet' };
  if (pathname === '/daleelak') return { view: 'daleelak' };
  if (pathname.startsWith('/projects/')) {
    const slug = decodeURIComponent(pathname.slice('/projects/'.length)).trim();
    if (slug) return { view: 'project', slug };
  }
  return { view: 'home' };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('nexaura_lang');
    return saved === 'ar' ? 'ar' : 'en';
  });

  const [route, setRoute] = useState<ActiveRoute>(() => parseLocationRoute());
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [designs, setDesigns] = useState<DesignItem[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSiteData = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/site-data'));
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        setSettings((prev) => prev || FALLBACK_SITE_SETTINGS);
        setProjects((prev) => (prev.length > 0 ? prev : FALLBACK_PROJECTS));
        setDesigns((prev) => (prev.length > 0 ? prev : FALLBACK_DESIGNS));
        setTestimonials((prev) => (prev.length > 0 ? prev : FALLBACK_TESTIMONIALS));
        return;
      }
      const data = await res.json();
      setSettings(data.settings);
      setProjects(data.projects || []);
      setDesigns(data.designs || FALLBACK_DESIGNS);
      setTestimonials(data.testimonials || FALLBACK_TESTIMONIALS);
    } catch {
      setSettings((prev) => prev || FALLBACK_SITE_SETTINGS);
      setProjects((prev) => (prev.length > 0 ? prev : FALLBACK_PROJECTS));
      setDesigns((prev) => (prev.length > 0 ? prev : FALLBACK_DESIGNS));
      setTestimonials((prev) => (prev.length > 0 ? prev : FALLBACK_TESTIMONIALS));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSiteData();
  }, [loadSiteData]);

  // Sync HTML dir, lang, and title for RTL/LTR + SEO (Veterinary Care enforces English LTR)
  useEffect(() => {
    const html = document.documentElement;
    if (route.view === 'vet') {
      html.lang = 'en';
      html.dir = 'ltr';
    } else {
      html.lang = lang;
      html.dir = lang === 'ar' ? 'rtl' : 'ltr';
      localStorage.setItem('nexaura_lang', lang);
    }
  }, [lang, route.view]);

  // Browser back/forward support
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocationRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Track public page views
  useEffect(() => {
    if (route.view === 'home') {
      fetch(apiUrl('/api/analytics/track'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_type: 'page_view', target_id: 'home' }),
      }).catch(() => {});
    } else if (route.view === 'project') {
      fetch(apiUrl('/api/analytics/track'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event_type: 'project_view', target_id: route.slug }),
      }).catch(() => {});
    }
  }, [route]);

  const navigateTo = (nextRoute: ActiveRoute, push = true) => {
    setRoute(nextRoute);
    if (!push) return;
    let url = '/';
    if (nextRoute.view === 'admin') url = '/admin';
    else if (nextRoute.view === 'vet') url = '/vet';
    else if (nextRoute.view === 'daleelak') url = '/daleelak';
    else if (nextRoute.view === 'project') {
      url = `/projects/${encodeURIComponent(nextRoute.slug)}`;
    }
    window.history.pushState({}, '', url);
  };

  const handleNavigateSection = (sectionId: string) => {
    if (route.view !== 'home') {
      navigateTo({ view: 'home' });
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
  };

  if (loading || !settings) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-sm font-medium tracking-[0.08em] text-[#101828]/65">
          NEXAURA
        </div>
      </div>
    );
  }

  if (route.view === 'admin') {
    return (
      <MotionConfig reducedMotion="user">
        <AdminDashboard
          lang={lang}
          onToggleLang={toggleLanguage}
          onExit={() => navigateTo({ view: 'home' })}
          onDataUpdated={loadSiteData}
          initialSettings={settings}
        />
      </MotionConfig>
    );
  }

  if (route.view === 'vet') {
    return (
      <MotionConfig reducedMotion="user">
        <VetPlatform onBackToNexaura={() => navigateTo({ view: 'home' })} />
      </MotionConfig>
    );
  }

  if (route.view === 'daleelak') {
    return (
      <MotionConfig reducedMotion="user">
        <DaleelakExperience
          initialLang={lang}
          onToggleLang={toggleLanguage}
          onBackToNexaura={() => navigateTo({ view: 'home' })}
        />
      </MotionConfig>
    );
  }

  const activeProject =
    route.view === 'project'
      ? projects.find((p) => p.slug === route.slug)
      : undefined;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-transparent text-[#101828] flex flex-col">
        <Blue3DBackground />

        <div className="relative z-10 flex flex-col min-h-screen">
          <Navbar
            companyName={settings.company_name}
            lang={lang}
            onToggleLang={toggleLanguage}
            onNavigateSection={handleNavigateSection}
            onOpenVet={() => navigateTo({ view: 'vet' })}
            isProjectDetail={Boolean(activeProject)}
          />

          {activeProject ? (
            <ProjectDetailsPage
              project={activeProject}
              lang={lang}
              onBack={() => handleNavigateSection('portfolio')}
              onContactForSimilar={() => handleNavigateSection('contact')}
              onOpenVet={() => navigateTo({ view: 'vet' })}
              onOpenDaleelak={() => navigateTo({ view: 'daleelak' })}
            />
          ) : (
            <main className="flex-1">
              <HeroSection
                settings={settings}
                lang={lang}
                onNavigateSection={handleNavigateSection}
              />
              <AboutSection settings={settings} lang={lang} />
              <ServicesSection settings={settings} lang={lang} />
              <PortfolioSection
                settings={settings}
                projects={projects}
                designs={designs}
                lang={lang}
                onSelectProject={(project) =>
                  navigateTo({ view: 'project', slug: project.slug })
                }
                onOpenVet={() => navigateTo({ view: 'vet' })}
                onContactForDesign={() => handleNavigateSection('contact')}
              />
              <ProcessSection settings={settings} lang={lang} />
              <TestimonialsSection testimonials={testimonials} lang={lang} />
              <ContactSection settings={settings} lang={lang} />
            </main>
          )}

          <Footer
            settings={settings}
            lang={lang}
            onNavigateSection={handleNavigateSection}
            onOpenAdmin={() => navigateTo({ view: 'admin' })}
            onOpenVet={() => navigateTo({ view: 'vet' })}
          />
        </div>
      </div>
    </MotionConfig>
  );
}
