import { useEffect, useState } from 'react';
import { Download, Instagram, Menu, MessageCircle, Phone, X } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

interface NavbarProps {
  installerUrl?: string;
}

const NAV_LINKS = [
  { href: '#sistema-real', label: 'O Sistema' },
  { href: '#lab-3d', label: 'Estúdio 3D' },
  { href: '#funcionalidades', label: 'Recursos' },
  { href: '#fluxo-ai', label: 'Fluxo AI' },
  { href: '#planos', label: 'Planos' },
  { href: '#faq', label: 'Dúvidas' },
  { href: '#contato', label: 'Contato' },
];

export function Navbar({ installerUrl }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#E6E4DC] shadow-xs'
          : 'bg-white/90 backdrop-blur-sm border-b border-[#EFECE5]'
      }`}
    >
      {/* Subtle Editorial Open Beta Announcement Bar */}
      <div className="bg-[#0B2226] text-[#DFEAEB] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-1 text-[11.5px]">
          <div className="flex items-center gap-2 text-center sm:text-left">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D4B07A] flex-shrink-0" />
            <span className="font-mono-tech uppercase tracking-wider text-[#D4B07A] font-semibold">
              Fase Beta Aberta
            </span>
            <span className="text-[#BDD0D3]">
              · Aberto para cadistas e laboratórios pioneiros testarem e enviarem sugestões de melhoria.
            </span>
          </div>
          <a
            href="#contato"
            className="font-semibold text-white hover:text-[#D4B07A] underline underline-offset-4 transition whitespace-nowrap"
          >
            Participar como pioneiro →
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[68px] flex items-center justify-between gap-4">
          {/* Architectural Monogram Brand */}
          <a href="#" className="flex items-center gap-3 flex-shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-[#0D5C63] flex items-center justify-center relative flex-shrink-0">
              <span className="font-display font-bold text-[#FAF9F6] text-base tracking-tight">
                F
              </span>
              <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#D4B07A]" />
            </div>
            <div className="leading-tight whitespace-nowrap">
              <div className="font-display font-bold text-base text-[#102027] tracking-tight flex items-center gap-2">
                <span>Fluxo CAD</span>
                <span className="font-mono-tech text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#FAF6EE] text-[#8A6838] border border-[#E3D5B9] font-semibold">
                  Beta
                </span>
              </div>
              <div className="text-[10px] font-mono-tech text-[#6B7C85] tracking-wide">
                por {CONTACT.companyName}
              </div>
            </div>
          </a>

          {/* Clean Single-Line Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="px-3 py-2 rounded-lg text-[13.5px] font-medium text-[#4A5C65] hover:text-[#102027] hover:bg-[#F5F4F0] transition whitespace-nowrap"
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Direct Contact & Primary CTA */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <a
              href={CONTACT.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg text-[#52626B] hover:text-[#0D5C63] hover:bg-[#F5F4F0] transition flex-shrink-0"
              title={`Instagram ${CONTACT.instagramHandle}`}
              aria-label={`Instagram ${CONTACT.instagramHandle}`}
            >
              <Instagram className="w-4 h-4" />
            </a>
            <a
              href={CONTACT.telHref}
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono-tech text-[#3F535C] hover:text-[#102027] hover:bg-[#F5F4F0] transition whitespace-nowrap flex-shrink-0"
            >
              <Phone className="w-3.5 h-3.5 text-[#0D5C63]" />
              {CONTACT.phoneDisplay}
            </a>
            {installerUrl && (
              <a
                href={installerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#0D2B30] hover:bg-[#143d44] text-white font-semibold text-xs transition whitespace-nowrap flex-shrink-0"
              >
                <Download className="w-3.5 h-3.5 text-[#D4B07A] flex-shrink-0" />
                Baixar App
              </a>
            )}
            <a
              href={buildWhatsappUrl(
                'Olá! Vim pelo site do Fluxo CAD e quero participar da Fase Beta Aberta com meu laboratório.'
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-xs sm:text-[13px] transition whitespace-nowrap flex-shrink-0"
            >
              <MessageCircle className="w-4 h-4 flex-shrink-0" />
              Entrar na Beta
            </a>
          </div>

          {/* Mobile Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg border border-[#E4E2DA] text-[#102027] cursor-pointer"
            aria-label="Abrir menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-b border-[#E4E2DA] px-4 pt-2 pb-5 space-y-3 shadow-lg">
          <div className="grid grid-cols-2 gap-1.5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg bg-[#F7F6F2] text-sm font-medium text-[#102027]"
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="flex flex-col gap-2 pt-2 border-t border-[#ECEAE3]">
            {installerUrl && (
              <a
                href={installerUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0D2B30] hover:bg-[#143d44] text-white font-semibold text-sm transition"
              >
                <Download className="w-4 h-4 text-[#D4B07A] flex-shrink-0" />
                Baixar Aplicativo Windows (.exe)
              </a>
            )}
            <a
              href={buildWhatsappUrl('Olá! Quero conhecer o Fluxo CAD para o meu laboratório.')}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0D5C63] text-white font-semibold text-sm"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp: {CONTACT.phoneDisplay}
            </a>
            <a
              href={CONTACT.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#E4E2DA] text-[#102027] text-sm font-medium"
            >
              <Instagram className="w-4 h-4 text-[#0D5C63]" />
              Instagram {CONTACT.instagramHandle}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
