import { useState } from 'react';
import {
  CheckCircle2,
  Maximize2,
  Monitor,
  Moon,
  Sparkles,
  Sun,
  X,
  ZoomIn,
} from 'lucide-react';
import { REAL_SCREENS } from '@/data/fluxoData';

export function SystemShowcaseSection() {
  const [activeId, setActiveId] = useState<string>(REAL_SCREENS[0].id);
  const [previewMode, setPreviewMode] = useState<'dark' | 'light'>('dark');
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const activeScreen = REAL_SCREENS.find((s) => s.id === activeId) || REAL_SCREENS[0];
  const hasLightVariant = Boolean(activeScreen.lightImage);
  const resolvedMode = previewMode === 'light' && hasLightVariant ? 'light' : 'dark';
  const currentImg =
    resolvedMode === 'light' && activeScreen.lightImage
      ? activeScreen.lightImage
      : activeScreen.darkImage;

  return (
    <section id="sistema-real" className="relative py-24 sm:py-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              <Monitor className="w-3.5 h-3.5" />
              Capturas Reais do Sistema em Produção
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              Veja o <span className="text-gradient-cad">Fluxo CAD funcionando</span> de verdade
            </h2>
            <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
              Sem mockups genéricos: navegue pelas telas reais do aplicativo rodando em alta
              resolução, alterne entre modo escuro CAD e modo claro executivo e clique para ampliar.
            </p>
          </div>

          {/* Dark / Light Real Screenshot Switcher */}
          <div className="flex items-center gap-2 self-start lg:self-auto">
            <span className="text-xs text-slate-400 font-mono-tech uppercase hidden sm:inline">
              Tema Real:
            </span>
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewMode('dark')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  resolvedMode === 'dark'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Azul Profundo
              </button>
              <button
                type="button"
                disabled={!hasLightVariant}
                onClick={() => setPreviewMode('light')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  !hasLightVariant
                    ? 'text-slate-600 cursor-not-allowed'
                    : resolvedMode === 'light'
                      ? 'bg-white text-slate-900 shadow cursor-pointer'
                      : 'text-slate-400 hover:text-white cursor-pointer'
                }`}
                title={
                  hasLightVariant
                    ? 'Ver captura real no tema Dia Clássico'
                    : 'Tema claro disponível em Visão Geral, Kanban e Fechamento'
                }
              >
                <Sun className="w-3.5 h-3.5" />
                Dia Clássico
              </button>
            </div>
          </div>
        </div>

        {/* Module Navigation Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-thin">
          {REAL_SCREENS.map((item) => {
            const active = item.id === activeScreen.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`flex-shrink-0 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/25 to-emerald-500/20 border-cyan-400/60 text-white shadow-lg shadow-cyan-500/10'
                    : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-100 hover:border-slate-700'
                }`}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Showcase Main Frame + Real Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop App Chrome Frame */}
          <div className="lg:col-span-8 glass-panel rounded-3xl overflow-hidden border border-slate-700/70 shadow-2xl shadow-black/50">
            {/* Native Desktop Title Bar */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-950/90 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-rose-500/80" />
                <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
                <span className="ml-2 text-xs font-mono-tech text-slate-400 truncate max-w-[220px] sm:max-w-none">
                  Fluxo CAD Desktop • {activeScreen.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-cyan-300 font-medium transition cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Ampliar Tela
              </button>
            </div>

            {/* Real Screenshot Image */}
            <div
              onClick={() => setLightboxOpen(true)}
              className="relative group cursor-zoom-in bg-slate-950 overflow-hidden"
            >
              <img
                src={currentImg}
                alt={`Tela real do sistema Fluxo CAD — ${activeScreen.label}`}
                className="w-full h-auto block object-cover transition duration-500 group-hover:scale-[1.012]"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition flex items-end justify-end p-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950/85 border border-cyan-400/40 text-xs font-semibold text-white">
                  <ZoomIn className="w-4 h-4 text-cyan-400" />
                  Clique para inspecionar em tela cheia
                </span>
              </div>
            </div>
          </div>

          {/* Side Real Feature Callouts */}
          <div className="lg:col-span-4 glass-panel rounded-3xl p-6 space-y-5 border border-slate-800">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 text-[11px] font-mono-tech uppercase">
                <Sparkles className="w-3 h-3" />
                {activeScreen.badge}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {activeScreen.title}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">{activeScreen.description}</p>
            </div>

            {/* Mini Telemetry Badges */}
            <div className="grid grid-cols-3 gap-2">
              {activeScreen.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-center"
                >
                  <div className="font-mono-tech text-xs font-bold text-cyan-300">{m.value}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{m.label}</div>
                </div>
              ))}
            </div>

            {/* Real Capabilities List */}
            <ul className="space-y-2.5 pt-2 border-t border-slate-800/80">
              {activeScreen.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Thumbnail Filmstrip of All Real Screenshots */}
        <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {REAL_SCREENS.map((item) => {
            const active = item.id === activeScreen.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`group rounded-2xl overflow-hidden border text-left transition cursor-pointer ${
                  active
                    ? 'border-cyan-400 ring-2 ring-cyan-400/25 bg-slate-900'
                    : 'border-slate-800 bg-slate-950/60 opacity-75 hover:opacity-100 hover:border-slate-700'
                }`}
              >
                <div className="aspect-video overflow-hidden bg-slate-950">
                  <img
                    src={item.darkImage}
                    alt={item.shortLabel}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                    loading="lazy"
                  />
                </div>
                <div className="px-2 py-1.5 text-[10px] font-semibold text-slate-300 truncate">
                  {item.shortLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-6xl w-full rounded-3xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
              <div>
                <div className="text-sm font-bold text-white">{activeScreen.label}</div>
                <div className="text-xs text-slate-400">
                  Captura real em alta definição ({resolvedMode === 'dark' ? 'Azul Profundo' : 'Dia Clássico'})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                aria-label="Fechar ampliação"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto bg-slate-950">
              <img
                src={currentImg}
                alt={`Fluxo CAD ${activeScreen.label}`}
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
