import { useEffect, useState } from 'react';
import { Instagram, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

const NAV_LINKS = [
  { href: '#sistema-real', label: 'Sistema Real' },
  { href: '#lab-3d', label: 'Lab 3D' },
  { href: '#funcionalidades', label: 'Funcionalidades' },
  { href: '#jarvis-ia', label: 'J.A.R.V.I.S. IA' },
  { href: '#planos', label: 'Planos' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contato', label: 'Contato' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#040711]/88 backdrop-blur-xl border-b border-slate-800/80 shadow-lg shadow-black/30'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-18 flex items-center justify-between gap-4">
          {/* Logo Brand */}
          <a href="#" className="flex items-center gap-2.5 group flex-shrink-0">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/35 flex items-center justify-center shadow-lg group-hover:border-cyan-400/70 transition flex-shrink-0">
              <span className="font-display font-bold text-white text-base tracking-tighter">F</span>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-gradient-to-tr from-cyan-400 to-emerald-400 ring-2 ring-[#040711]" />
            </div>
            <div className="leading-tight whitespace-nowrap">
              <div className="font-display font-bold text-base text-white tracking-tight flex items-center gap-1.5">
                Fluxo CAD
                <span className="hidden sm:inline-block text-[10px] font-mono-tech uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                  PRO
                </span>
              </div>
              <div className="text-[10px] font-mono-tech text-slate-400 tracking-wide">
                by {CONTACT.companyName}
              </div>
            </div>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <a
              href={CONTACT.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-pink-400 transition flex-shrink-0"
              title={`Instagram ${CONTACT.instagramHandle}`}
              aria-label={`Instagram ${CONTACT.instagramHandle}`}
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href={CONTACT.telHref}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-xs font-mono-tech text-slate-300 hover:text-white transition whitespace-nowrap flex-shrink-0"
            >
              <Phone className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
              {CONTACT.phoneDisplay}
            </a>
            <a
              href={buildWhatsappUrl(
                'Olá! Vim pela landing page do Fluxo CAD e gostaria de solicitar uma demonstração empresarial.'
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-semibold text-xs sm:text-sm shadow-lg shadow-cyan-500/20 transition whitespace-nowrap flex-shrink-0"
            >
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              Solicitar Demo
            </a>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-200 cursor-pointer"
            aria-label="Abrir menu de navegação"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#060B18]/98 backdrop-blur-xl border-b border-slate-800 px-4 pt-2 pb-5 space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-xl bg-slate-900/70 text-sm font-medium text-slate-200 hover:bg-slate-800"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
            <a
              href={buildWhatsappUrl('Olá! Quero conhecer o Fluxo CAD para o meu laboratório.')}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp: {CONTACT.phoneDisplay}
            </a>
            <a
              href={CONTACT.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm"
            >
              <Instagram className="w-4 h-4 text-pink-400" />
              Instagram {CONTACT.instagramHandle}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
