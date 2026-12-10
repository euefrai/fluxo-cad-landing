import { useState } from 'react';
import { Instagram, MessageCircle, Phone, ShieldCheck, X } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function Footer() {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="border-t border-slate-800/80 bg-[#03050c] text-slate-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-slate-800/80">
          {/* Brand Column */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/35 flex items-center justify-center">
                <span className="font-display font-bold text-white text-lg">F</span>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-gradient-to-tr from-cyan-400 to-emerald-400 ring-2 ring-[#03050c]" />
              </div>
              <div>
                <div className="font-display font-bold text-lg text-white">Fluxo CAD</div>
                <div className="text-xs font-mono-tech text-slate-500">
                  Desenvolvido por {CONTACT.companyName}
                </div>
              </div>
            </div>

            <p className="text-sm text-slate-400 leading-relaxed max-w-md">
              Plataforma empresarial desktop e rede local (LAN) para gestão completa de estúdios
              Exocad e laboratórios de prótese digital — com Kanban 5 etapas, Odontograma FDI, PIX
              automático, DRE real e Assistente IA J.A.R.V.I.S.
            </p>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Sistemas & Central OTA Operacionais
            </div>
          </div>

          {/* Navigation Column */}
          <div className="lg:col-span-2 space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-white font-semibold">
              Navegação
            </div>
            <ul className="space-y-2 text-sm">
              {[
                { href: '#sistema-real', label: 'Telas Reais' },
                { href: '#lab-3d', label: 'Laboratório 3D' },
                { href: '#funcionalidades', label: 'Funcionalidades' },
                { href: '#jarvis-ia', label: 'J.A.R.V.I.S. IA' },
                { href: '#planos', label: 'Planos & Vitalício' },
                { href: '#faq', label: 'Perguntas Frequentes' },
              ].map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="hover:text-cyan-300 transition">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Solutions Column */}
          <div className="lg:col-span-2 space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-white font-semibold">
              Ecossistema
            </div>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>Exocad .dentalProject</li>
              <li>Kanban 5 Etapas + Timer</li>
              <li>Odontograma FDI 32 Dentes</li>
              <li>Fechamento + QR Code PIX</li>
              <li>DRE & Comissões Equipe</li>
              <li>SQLite Local & Rede LAN</li>
            </ul>
          </div>

          {/* Direct Contact Column */}
          <div className="lg:col-span-3 space-y-3">
            <div className="text-xs font-mono-tech uppercase tracking-wider text-white font-semibold">
              Contato Direto
            </div>
            <div className="space-y-2.5 text-sm">
              <a
                href={CONTACT.telHref}
                className="flex items-center gap-2.5 text-slate-300 hover:text-cyan-300 transition"
              >
                <Phone className="w-4 h-4 text-cyan-400" />
                <span className="font-mono-tech">{CONTACT.phoneDisplay}</span>
              </a>
              <a
                href={buildWhatsappUrl('Olá! Vim pelo rodapé da página do Fluxo CAD.')}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 text-slate-300 hover:text-emerald-300 transition"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>WhatsApp Comercial</span>
              </a>
              <a
                href={CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2.5 text-slate-300 hover:text-pink-400 transition"
              >
                <Instagram className="w-4 h-4 text-pink-400" />
                <span>Instagram {CONTACT.instagramHandle}</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} <strong className="text-slate-300">Fluxo CAD</strong> •{' '}
            {CONTACT.companyName}. Todos os direitos reservados.
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:text-slate-300 transition cursor-pointer"
            >
              Privacidade & LGPD
            </button>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:text-slate-300 transition cursor-pointer"
            >
              Termos de Licenciamento
            </button>
          </div>
        </div>
      </div>

      {/* Simple Legal Info Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLegalModal(null)}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-slate-950 border border-slate-800 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-white font-bold">
                <ShieldCheck className="w-5 h-5 text-cyan-400" />
                {legalModal === 'privacy' ? 'Privacidade & LGPD' : 'Termos de Licenciamento'}
              </div>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {legalModal === 'privacy'
                ? 'O Fluxo CAD foi projetado em arquitetura local-first: os dados de pacientes, dentistas, valores e arquivos STL permanecem armazenados localmente no banco SQLite do laboratório contratante, sem comercialização de dados ou dependência obrigatória de servidores externos.'
                : 'As licenças do Fluxo CAD (Planos SaaS ou Licença Vitalícia) são emitidas oficialmente pela VEXX Web com código exclusivo vinculado à estação autorizada, incluindo suporte técnico e acesso às atualizações compatíveis conforme o plano contratado.'}
            </p>
            <div className="text-xs text-slate-400 pt-2 border-t border-slate-800">
              Dúvidas jurídicas ou comerciais: {CONTACT.phoneDisplay} • {CONTACT.instagramHandle}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
