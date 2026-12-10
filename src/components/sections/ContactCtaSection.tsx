import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Instagram,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function ContactCtaSection() {
  const [name, setName] = useState('');
  const [studio, setStudio] = useState('');
  const [profile, setProfile] = useState('Laboratório / Estúdio Digital');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const lines = [
      'Olá, equipe VEXX Web! Vim pela landing page do *Fluxo CAD* e quero agendar uma demonstração.',
      name.trim() ? `• *Nome:* ${name.trim()}` : null,
      studio.trim() ? `• *Laboratório/Estúdio:* ${studio.trim()}` : null,
      `• *Perfil:* ${profile}`,
      notes.trim() ? `• *Objetivo:* ${notes.trim()}` : null,
    ].filter(Boolean);

    window.open(buildWhatsappUrl(lines.join('\n')), '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="contato"
      className="relative py-24 sm:py-28 border-t border-slate-800/70 overflow-hidden bg-cad-grid"
    >
      <div className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-cyan-500/12 blur-[140px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Direct Channels & Commercial Trust */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                <MessageCircle className="w-3.5 h-3.5" />
                Atendimento Direto & Implantação
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                Leve o <span className="text-gradient-cad">Fluxo CAD</span> para a sua bancada hoje
              </h2>
              <p className="text-slate-400 text-base leading-relaxed">
                Fale diretamente com a equipe técnica da <strong className="text-white">{CONTACT.companyName}</strong>.
                Fazemos demonstração ao vivo, configuramos a integração com sua pasta Exocad e
                deixamos o sistema pronto na rede do seu laboratório.
              </p>
            </div>

            {/* Direct Contact Cards */}
            <div className="space-y-3">
              <a
                href={buildWhatsappUrl('Olá! Quero conversar sobre o Fluxo CAD para o meu laboratório.')}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 p-5 rounded-2xl glass-panel border border-emerald-500/30 hover:border-emerald-400/70 transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-xs font-mono-tech uppercase text-emerald-300">
                      Telefone & WhatsApp Comercial
                    </div>
                    <div className="text-lg font-bold font-mono-tech text-white mt-0.5">
                      {CONTACT.phoneDisplay}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-emerald-400 group-hover:translate-x-1 transition" />
              </a>

              <a
                href={CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 p-5 rounded-2xl glass-panel border border-pink-500/25 hover:border-pink-400/60 transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500/20 to-violet-500/20 border border-pink-500/30 flex items-center justify-center flex-shrink-0">
                    <Instagram className="w-5 h-5 text-pink-400" />
                  </div>
                  <div>
                    <div className="text-xs font-mono-tech uppercase text-pink-300">
                      Instagram Oficial
                    </div>
                    <div className="text-lg font-bold text-white mt-0.5">
                      {CONTACT.instagramHandle}
                    </div>
                    <div className="text-xs text-slate-400">instagram.com/vexx_web</div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-pink-400 group-hover:translate-x-1 transition" />
              </a>
            </div>

            {/* Onboarding Guarantee */}
            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                Implantação Assistida Inclusa
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-400">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Configuração Exocad Watcher
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Ajuste de Rede Wi-Fi LAN
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Setup J.A.R.V.I.S. + Voz
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Importação da Tabela de Preços
                </span>
              </div>
            </div>
          </div>

          {/* Right Quick Briefing Form -> Opens Pre-filled WhatsApp */}
          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 sm:p-9 border border-cyan-500/25">
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-white">Solicite uma Demonstração Personalizada</h3>
              <p className="text-sm text-slate-400 mt-1">
                Preencha em 20 segundos e já inicie o atendimento direto no nosso WhatsApp com seu
                cenário pronto.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Seu Nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Dr. Rafael / Tiago Silva"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Nome do Laboratório ou Estúdio
                  </label>
                  <input
                    type="text"
                    value={studio}
                    onChange={(e) => setStudio(e.target.value)}
                    placeholder="Ex.: Precision Digital Lab"
                    className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Perfil da Operação
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    'Cadista Solo (Home Office)',
                    'Laboratório / Estúdio Digital',
                    'Grande Lab + Fresadora 5 Eixos',
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setProfile(opt)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-center transition cursor-pointer ${
                        profile === opt
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950/75 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  O que você mais deseja resolver hoje? (opcional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Automatizar fechamento PIX, controlar comissões de 4 cadistas, integrar com Exocad e testar o J.A.R.V.I.S..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-950/90 border border-slate-800 focus:border-cyan-400 focus:outline-none text-sm text-white placeholder:text-slate-500 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-bold text-sm sm:text-base shadow-xl shadow-cyan-500/20 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Iniciar Atendimento no WhatsApp ({CONTACT.phoneDisplay})
              </button>

              <p className="text-center text-[11px] text-slate-500">
                Resposta rápida em horário comercial • Atendimento direto via WhatsApp oficial ou
                Direct no Instagram{' '}
                <a
                  href={CONTACT.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-400 hover:underline"
                >
                  {CONTACT.instagramHandle}
                </a>
                .
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
