import { useState } from 'react';
import { Menu, X, Globe } from 'lucide-react';
import type { Language } from '../types';
import { UI_COPY } from '../i18n/translations';

interface NavbarProps {
  companyName: string;
  lang: Language;
  onToggleLang: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenVet: () => void;
  isProjectDetail?: boolean;
}

export function Navbar({
  companyName,
  lang,
  onToggleLang,
  onNavigateSection,
  onOpenVet,
  isProjectDetail = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const copy = UI_COPY[lang].nav;

  const navLinks = [
    { id: 'home', label: copy.home },
    { id: 'about', label: copy.about },
    { id: 'services', label: copy.services },
    { id: 'portfolio', label: copy.portfolio },
    { id: 'process', label: copy.process },
  ];

  const handleNav = (id: string) => {
    setMobileOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#101828]/8">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="text-lg sm:text-xl font-semibold tracking-[0.06em] text-[#101828] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3563E9]"
        >
          {companyName || 'NEXAURA'}
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#101828]/75">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleNav(link.id)}
              className="relative py-1 hover:text-[#101828] transition-colors whitespace-nowrap shrink-0 cursor-pointer after:content-[''] after:absolute after:bottom-0 after:inset-x-0 after:h-[1.5px] after:bg-[#3563E9] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3563E9]"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenVet();
            }}
            className="relative py-1 text-[#064E3B] hover:text-[#022C22] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer after:content-[''] after:absolute after:bottom-0 after:inset-x-0 after:h-[1.5px] after:bg-[#064E3B] after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#064E3B]"
          >
            Vet Care
          </button>
        </nav>

        {/* Zone 3: Language Switcher + Primary CTA */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Switch language"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#101828]/80 hover:text-[#3563E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#3563E9] rounded-md"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{copy.switchLang}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav(isProjectDetail ? 'portfolio' : 'contact')}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#3563E9] hover:bg-[#2851CC] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3563E9]"
          >
            {copy.contact}
          </button>
        </div>

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            aria-label="Switch language"
            className="min-h-[44px] px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#101828] hover:text-[#3563E9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-4 h-4" />
            <span>{copy.switchLang}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#101828] rounded-lg hover:bg-[#F3F5F8] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-[#101828]/10 px-5 pb-5 pt-2">
          <nav className="flex flex-col divide-y divide-[#101828]/6">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNav(link.id)}
                className="min-h-[44px] text-start text-sm font-medium text-[#101828] hover:text-[#3563E9] transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenVet();
              }}
              className="min-h-[44px] text-start text-sm font-semibold text-[#064E3B] hover:text-[#022C22] transition-colors cursor-pointer"
            >
              Vet Care
            </button>
          </nav>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => handleNav('contact')}
              className="w-full min-h-[44px] px-4 py-2.5 text-sm font-medium text-white bg-[#3563E9] hover:bg-[#2851CC] rounded-lg transition-colors cursor-pointer"
            >
              {copy.contact}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
