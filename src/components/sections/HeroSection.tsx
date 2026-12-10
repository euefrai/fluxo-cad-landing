import { ArrowRight, CheckCircle2, Cpu, MessageCircle, Play, ShieldCheck, Sparkles } from 'lucide-react';
import { HeroDentalScene } from '@/components/3d/HeroDentalScene';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function HeroSection() {
  return (
    <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-24 overflow-hidden bg-cad-grid">
      {/* Ambient Radial Backlights */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-cyan-500/12 blur-[130px]" />
      <div className="pointer-events-none absolute top-40 -right-24 w-[460px] h-[460px] rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900/90 border border-cyan-500/30 text-xs font-medium text-cyan-200 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Exocad Ready • IA Local J.A.R.V.I.S. • Desktop Windows & Rede LAN</span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-tight text-white leading-[1.08]">
              O sistema operacional dos{' '}
              <span className="text-gradient-cad">laboratórios CAD/CAM</span> de alta precisão
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              O <strong className="text-white">Fluxo CAD</strong> unifica produção Exocad, Kanban 5
              etapas com cronômetro, Odontograma FDI, comissões de equipe, DRE líquido, folha de
              fechamento com <strong className="text-emerald-300">QR Code PIX automático</strong> e
              um assistente de IA por voz e visão de tela — rodando 100% no seu PC e na rede Wi-Fi
              do laboratório.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <a
                href={buildWhatsappUrl(
                  'Olá! Quero agendar uma demonstração ao vivo do Fluxo CAD e conhecer as condições comerciais.'
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-bold text-sm shadow-xl shadow-cyan-500/25 transition whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 flex-shrink-0" />
                Agendar Demonstração Ao Vivo
                <ArrowRight className="w-4 h-4 flex-shrink-0" />
              </a>

              <a
                href="#sistema-real"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-slate-900/85 hover:bg-slate-800 border border-slate-700/80 text-white font-semibold text-sm transition whitespace-nowrap"
              >
                <Play className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                Ver Telas Reais
              </a>
            </div>

            {/* Key Guarantees */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Dados 100% locais (SQLite)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-cyan-400" />
                Opera offline & Wi-Fi LAN
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-violet-400" />
                Atendimento direto: {CONTACT.phoneDisplay}
              </span>
            </div>

            {/* Enterprise Capability Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-800/80">
              {[
                { value: '5 Etapas', label: 'Kanban Exocad + Timer' },
                { value: '32 Dentes', label: 'Odontograma FDI Real' },
                { value: 'PIX BR Code', label: 'QR Code na Folha' },
                { value: '0 MB VRAM', label: 'Voz PT-BR + Whisper' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-2xl bg-slate-900/65 border border-slate-800/80"
                >
                  <div className="font-display font-bold text-base sm:text-lg text-white">
                    {stat.value}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Interactive 3D CAD Viewport */}
          <div className="lg:col-span-6">
            <HeroDentalScene />
          </div>
        </div>
      </div>
    </section>
  );
}
