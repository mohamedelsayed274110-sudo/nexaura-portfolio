import { ArrowUpRight, Lock } from 'lucide-react';
import type { Language, SiteSettings } from '../types';
import { UI_COPY } from '../i18n/translations';

interface FooterProps {
  settings: SiteSettings;
  lang: Language;
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  onOpenVet: () => void;
}

export function Footer({
  settings,
  lang,
  onNavigateSection,
  onOpenAdmin,
  onOpenVet,
}: FooterProps) {
  const copy = UI_COPY[lang];
  const nav = copy.nav;
  const year = new Date().getFullYear();

  const socialLinks = [
    { label: 'Instagram', url: settings.instagram_url },
    { label: 'LinkedIn', url: settings.linkedin_url },
    { label: 'X', url: settings.x_url },
    { label: 'GitHub', url: settings.github_url },
  ].filter((item) => item.url && item.url.startsWith('http'));

  return (
    <footer className="bg-[#101828] text-white border-t border-white/10">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <div className="text-xl font-semibold tracking-[0.06em]">
              {settings.company_name || 'NEXAURA'}
            </div>
            <p className="text-sm text-white/70 leading-relaxed max-w-md">
              {lang === 'ar' ? settings.about_mission_ar : settings.about_mission_en}
            </p>
          </div>

          <div className="md:col-span-4 space-y-3">
            <div className="text-xs font-medium text-white/50 tracking-wide">
              {copy.footer.navigation}
            </div>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm text-white/80">
              {[
                { id: 'home', label: nav.home },
                { id: 'about', label: nav.about },
                { id: 'services', label: nav.services },
                { id: 'portfolio', label: nav.portfolio },
                { id: 'process', label: nav.process },
                { id: 'contact', label: nav.contact },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateSection(item.id)}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={onOpenVet}
                  className="text-[#E5C98B] hover:text-white transition-colors cursor-pointer"
                >
                  Vet Care Platform
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <div className="text-xs font-medium text-white/50 tracking-wide">
              {copy.footer.connect}
            </div>
            <div className="flex flex-col gap-2.5 text-sm text-white/80">
              {settings.contact_email && (
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="hover:text-white transition-colors truncate"
                >
                  {settings.contact_email}
                </a>
              )}
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 hover:text-[#3563E9] transition-colors w-fit"
                >
                  <span>{social.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-white/55">
          <div>
            © {year} {settings.company_name || 'NEXAURA'}. {copy.footer.rights}
          </div>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 text-white/55 hover:text-white transition-colors cursor-pointer py-1"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{copy.footer.ownerAccess}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
