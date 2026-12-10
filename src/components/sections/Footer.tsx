import { useRef, useState } from 'react';
import { Instagram, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

interface FooterProps {
  onSecretAdminTrigger?: () => void;
}

export function Footer({ onSecretAdminTrigger }: FooterProps) {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);
  const tapStateRef = useRef({ count: 0, lastAt: 0 });

  const handleSecretLogoClick = () => {
    const now = Date.now();
    if (now - tapStateRef.current.lastAt > 4000) {
      tapStateRef.current.count = 0;
    }
    tapStateRef.current.count += 1;
    tapStateRef.current.lastAt = now;
    if (tapStateRef.current.count >= 7) {
      tapStateRef.current.count = 0;
      onSecretAdminTrigger?.();
    }
  };

  return (
    <footer className="bg-[#0B2226] text-[#B7C9CC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSecretLogoClick}
                className="w-9 h-9 rounded-xl bg-[#15454B] border border-[#D4B07A]/35 flex items-center justify-center relative select-none"
                aria-label="Fluxo CAD"
              >
                <span className="font-display font-bold text-[#FAF9F6] text-base">F</span>
                <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#D4B07A]" />
              </button>
              <div>
                <div className="font-display font-bold text-base text-white flex items-center gap-2">
                  <span>Fluxo CAD</span>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-[#D4B07A] border border-[#D4B07A]/30">
                    Beta Aberta
                  </span>
                </div>
                <div className="text-xs font-mono-tech text-[#8CA6AA]">
                  Desenvolvido por {CONTACT.companyName}
                </div>
              </div>
            </div>

            <p className="text-sm text-[#9FB6BA] leading-relaxed max-w-md">
              Software desktop e rede local (LAN) para gestão de laboratórios de prótese digital e
              estúdios Exocad — integrando produção em Kanban, Odontograma FDI, fechamento com QR
              Code PIX, DRE líquido e assistente de voz.
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <div className="font-mono-tech text-[11px] uppercase tracking-wider text-white font-semibold">
              Navegação
            </div>
            <ul className="space-y-2 text-sm">
              {[
                { href: '#sistema-real', label: 'Telas reais' },
                { href: '#lab-3d', label: 'Estúdio 3D' },
                { href: '#funcionalidades', label: 'Recursos' },
                { href: '#fluxo-ai', label: 'Fluxo AI' },
                { href: '#planos', label: 'Planos e Vitalício' },
                { href: '#faq', label: 'Dúvidas' },
              ].map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="hover:text-white transition">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Capabilities */}
          <div className="lg:col-span-2 space-y-3">
            <div className="font-mono-tech text-[11px] uppercase tracking-wider text-white font-semibold">
              Módulos
            </div>
            <ul className="space-y-2 text-sm text-[#9FB6BA]">
              <li>Leitor Exocad XML</li>
              <li>Kanban 5 etapas</li>
              <li>Odontograma FDI</li>
              <li>Fechamento PIX</li>
              <li>Equipe e DRE</li>
              <li>SQLite local + LAN</li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="lg:col-span-3 space-y-3">
            <div className="font-mono-tech text-[11px] uppercase tracking-wider text-white font-semibold">
              Contato Oficial
            </div>
            <div className="space-y-2.5 text-sm">
              <a
                href={CONTACT.telHref}
                className="flex items-center gap-2.5 text-[#DFEAEB] hover:text-white transition"
              >
                <Phone className="w-4 h-4 text-[#D4B07A]" />
                <span className="font-mono-tech">{CONTACT.phoneDisplay}</span>
              </a>
              <a
                href={buildWhatsappUrl('Olá! Vim pelo rodapé do site do Fluxo CAD.')}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 text-[#DFEAEB] hover:text-white transition"
              >
                <MessageCircle className="w-4 h-4 text-[#D4B07A]" />
                <span>WhatsApp Comercial</span>
              </a>
              <a
                href={CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 text-[#DFEAEB] hover:text-white transition"
              >
                <Instagram className="w-4 h-4 text-[#D4B07A]" />
                <span>Instagram {CONTACT.instagramHandle}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8CA6AA]">
          <div>
            © {new Date().getFullYear()} <strong className="text-white">Fluxo CAD</strong> ·{' '}
            {CONTACT.companyName}. Todos os direitos reservados.
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-white transition cursor-pointer"
            >
              Privacidade e LGPD
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-white transition cursor-pointer"
            >
              Termos de Licenciamento
            </button>
          </div>
        </div>
      </div>

      {/* Clean Legal Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-[#102027]/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="max-w-lg w-full rounded-2xl bg-white border border-[#E4E2DA] p-6 space-y-4 shadow-2xl text-[#102027]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="w-5 h-5 text-[#0D5C63]" />
                {legalModal === 'privacy' ? 'Privacidade e LGPD' : 'Termos de Licenciamento'}
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#F4F3EE] text-[#52626B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[#4A5C65] leading-relaxed">
              {legalModal === 'privacy'
                ? 'O Fluxo CAD adota arquitetura local-first: registros de pacientes, dentistas, valores e caminhos STL permanecem armazenados localmente no banco SQLite do laboratório contratante, sem comercialização de dados ou dependência obrigatória de servidores externos.'
                : 'A Licença Vitalícia do Fluxo CAD é emitida oficialmente pela VEXX Web com código exclusivo vinculado ao computador autorizado, contemplando o aplicativo desktop na fase Beta aberta e atualizações liberadas via Central OTA.'}
            </p>
            <div className="text-xs text-[#6B7C85] pt-2 border-t border-[#ECEAE3]">
              Contato oficial: {CONTACT.phoneDisplay} · {CONTACT.instagramHandle}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
