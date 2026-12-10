import { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Keyboard,
  Mic,
  Sparkles,
  Terminal,
  Volume2,
} from 'lucide-react';
import { JARVIS_SCENARIOS } from '@/data/fluxoData';

export function JarvisAiSection() {
  const [activeScenarioId, setActiveScenarioId] = useState(JARVIS_SCENARIOS[0].id);
  const scenario =
    JARVIS_SCENARIOS.find((s) => s.id === activeScenarioId) || JARVIS_SCENARIOS[0];

  return (
    <section
      id="jarvis-ia"
      className="relative py-24 sm:py-28 border-t border-slate-800/70 overflow-hidden"
    >
      <div className="pointer-events-none absolute top-1/2 left-1/4 -translate-y-1/2 w-[560px] h-[560px] rounded-full bg-emerald-500/8 blur-[140px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              <Sparkles className="w-3.5 h-3.5" />
              J.A.R.V.I.S. — IA Multimodal & Voz Nativa
            </span>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-[1.1]">
              Comande o laboratório por{' '}
              <span className="text-gradient-cad">voz, print ou atalho global</span>
            </h2>

            <p className="text-slate-400 text-base leading-relaxed">
              Sem sair do Exocad ou do WhatsApp: diga{' '}
              <strong className="text-emerald-300">"Ei Jarvis"</strong> ou pressione{' '}
              <kbd className="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 font-mono-tech text-xs text-cyan-200">
                Ctrl + Shift + Space
              </kbd>
              . O assistente enxerga prints da sua tela, cadastra casos, calcula o DRE, localiza
              arquivos STL no computador e responde com voz natural brasileira.
            </p>

            {/* AI Capabilities Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                {
                  icon: Volume2,
                  title: 'Motor de Voz Triplo',
                  desc: 'Gemini TTS, Neural PT-BR HD e Kokoro-82M 100% offline (0 MB VRAM).',
                },
                {
                  icon: Mic,
                  title: 'Whisper PT-BR Local',
                  desc: 'Reconhecimento de voz nativo rodando na CPU sem disputar GPU com o Exocad.',
                },
                {
                  icon: Brain,
                  title: 'Memória em 3 Camadas',
                  desc: 'Lembra preferências técnicas de cada doutor, regras financeiras e foco atual.',
                },
                {
                  icon: Cpu,
                  title: 'Local ou Híbrido',
                  desc: 'Privacidade total com Ollama (Qwen3-VL / Gemma3) ou aceleração Gemini.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/90 space-y-1.5"
                  >
                    <Icon className="w-4 h-4 text-emerald-400" />
                    <div className="text-sm font-bold text-white">{item.title}</div>
                    <div className="text-xs text-slate-400 leading-relaxed">{item.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive J.A.R.V.I.S. Command Simulator */}
          <div className="lg:col-span-7 space-y-4">
            {/* Scenario Tabs */}
            <div className="flex flex-wrap gap-2">
              {JARVIS_SCENARIOS.map((sc) => {
                const active = sc.id === scenario.id;
                const Icon =
                  sc.inputMode === 'voz' ? Mic : sc.inputMode === 'print' ? ImageIcon : Keyboard;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScenarioId(sc.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 shadow-lg shadow-emerald-500/10'
                        : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {sc.tag}
                  </button>
                );
              })}
            </div>

            {/* Interactive Hologram Console Frame */}
            <div className="glass-panel rounded-3xl overflow-hidden border border-emerald-500/25 shadow-2xl">
              {/* Console Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-slate-950/85 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      J.A.R.V.I.S. • Controle Total
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono-tech bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                        OLLAMA + GEMINI ONLINE
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-tech text-slate-500">
                      Motor: qwen3-vl:4b-instruct • Escuta "Ei Jarvis" Ativa
                    </div>
                  </div>
                </div>

                {/* Live Voice Waveform Visual */}
                <div className="flex items-center gap-1 h-6 px-2.5 rounded-lg bg-slate-900 border border-slate-800">
                  {[0.3, 0.7, 1, 0.5, 0.85, 0.4, 0.9, 0.6].map((h, i) => (
                    <span
                      key={i}
                      className="w-0.5 rounded-full bg-emerald-400 animate-wave-bar"
                      style={{
                        height: `${Math.round(h * 16)}px`,
                        animationDelay: `${i * 0.11}s`,
                      }}
                    />
                  ))}
                  <span className="ml-1.5 text-[10px] font-mono-tech text-emerald-300">VOZ HD</span>
                </div>
              </div>

              {/* Conversation Body */}
              <div className="p-5 sm:p-6 space-y-4 bg-slate-950/50">
                {/* User Command Bubble */}
                <div className="flex justify-end">
                  <div className="max-w-[90%] rounded-2xl rounded-tr-sm px-4 py-3 bg-cyan-500/15 border border-cyan-500/30 text-sm text-cyan-50 leading-relaxed">
                    <div className="text-[10px] font-mono-tech uppercase text-cyan-300 mb-1">
                      Entrada ({scenario.inputMode.toUpperCase()})
                    </div>
                    {scenario.command}
                  </div>
                </div>

                {/* Tool Calling Trace */}
                <div className="space-y-1.5">
                  {scenario.actions.map((act) => (
                    <div
                      key={act.tool}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                      <span className="font-mono-tech text-cyan-300 text-[11px]">{act.tool}</span>
                      <span className="text-slate-400 truncate">— {act.summary}</span>
                    </div>
                  ))}
                </div>

                {/* Assistant Reply + Rich Widget Card */}
                <div className="rounded-2xl rounded-tl-sm p-4 bg-slate-900/85 border border-slate-800 space-y-4">
                  <p className="text-sm text-slate-200 leading-relaxed">{scenario.reply}</p>

                  {/* Rich Interactive System Widget */}
                  <div className="rounded-2xl p-4 bg-slate-950/90 border border-slate-800/90 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <span className="text-xs font-bold text-white">{scenario.resultCard.title}</span>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono-tech font-semibold text-emerald-300">
                        {scenario.resultCard.badge}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {scenario.resultCard.rows.map((r) => (
                        <div
                          key={r.label}
                          className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/70"
                        >
                          <div className="text-[10px] font-mono-tech uppercase text-slate-500">
                            {r.label}
                          </div>
                          <div
                            className={`text-xs font-semibold mt-0.5 ${
                              r.accent === 'emerald'
                                ? 'text-emerald-300 font-mono-tech'
                                : r.accent === 'cyan'
                                  ? 'text-cyan-300 font-mono-tech'
                                  : r.accent === 'amber'
                                    ? 'text-amber-300 font-mono-tech'
                                    : 'text-slate-100'
                            }`}
                          >
                            {r.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
