import { useState } from 'react';
import { Menu, Upload, X } from 'lucide-react';
import type { NavSection } from '../types/paper';
import { EditikitLogo } from './EditikitLogo';

interface NavbarProps {
  activeNav: NavSection;
  onNavigate: (section: NavSection) => void;
  onQuickUploadClick: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'papers', label: 'My Papers' },
  { id: 'workspace', label: 'Analyze & Edit' },
  { id: 'ieee', label: 'IEEE Formatting' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'help', label: 'Help' },
];

export function Navbar({
  activeNav,
  onNavigate,
  onQuickUploadClick,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: NavSection) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D6E9F8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark (single-line wordmark) */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#2476A8] rounded-lg cursor-pointer shrink-0"
          aria-label="EDITIKIT Home"
        >
          <EditikitLogo size="md" />
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
          aria-label="Main navigation"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-2 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isActive
                    ? 'text-[#2476A8] font-semibold'
                    : 'text-[#4E6A80] hover:text-[#183247]'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[13px] h-[2.5px] rounded-full bg-[#2476A8]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onQuickUploadClick}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] active:scale-[0.99] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Upload Paper</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[#183247] hover:bg-[#EAF6FF] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-[#E6F2FC] px-4 py-3 shadow-lg">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EAF6FF] text-[#2476A8] font-semibold'
                      : 'text-[#183247] hover:bg-[#F5FAFF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onQuickUploadClick();
              }}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2476A8] text-white text-sm font-semibold hover:bg-[#1B5D87] cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Paper</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
