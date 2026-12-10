import { useState } from 'react';
import { Check, Maximize2, Moon, Sun, X, ZoomIn } from 'lucide-react';
import { REAL_SCREENS } from '@/data/fluxoData';

export function SystemShowcaseSection() {
  const [activeId, setActiveId] = useState<string>(REAL_SCREENS[0].id);
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light');
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);

  const activeScreen = REAL_SCREENS.find((s) => s.id === activeId) || REAL_SCREENS[0];
  const currentImg = previewMode === 'light' ? activeScreen.lightImage : activeScreen.darkImage;

  return (
    <section id="sistema-real" className="py-24 sm:py-28 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Capturas Reais · Versão Beta Atual
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
              Conheça cada tela do{' '}
              <span className="font-serif-accent italic font-normal text-[#0D5C63]">
                Fluxo CAD
              </span>{' '}
              funcionando de verdade.
            </h2>
            <p className="text-[#52626B] text-base sm:text-lg leading-relaxed">
              Capturas reais do aplicativo rodando com dados fictícios de demonstração. Navegue
              pelos módulos já implementados na Beta, alterne entre Dia Clássico e Modo Noturno CAD
              e clique para ampliar.
            </p>
          </div>

          {/* Subtle Theme Switcher */}
          <div className="inline-flex items-center p-1 rounded-xl bg-[#F4F3EE] border border-[#E4E2DA] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setPreviewMode('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                previewMode === 'light'
                  ? 'bg-white text-[#102027] shadow-xs'
                  : 'text-[#52626B] hover:text-[#102027]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-[#B08952]" />
              Dia Clássico
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                previewMode === 'dark'
                  ? 'bg-[#102027] text-white shadow-xs'
                  : 'text-[#52626B] hover:text-[#102027]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Noturno CAD
            </button>
          </div>
        </div>

        {/* Clean Architectural Underlined Module Tabs */}
        <div className="border-b border-[#E6E4DC] mb-8 overflow-x-auto">
          <div className="flex items-center gap-1 min-w-max">
            {REAL_SCREENS.map((item) => {
              const active = item.id === activeScreen.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveId(item.id)}
                  className={`relative px-4 py-3.5 text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                    active ? 'text-[#0D5C63] font-semibold' : 'text-[#5C6D76] hover:text-[#102027]'
                  }`}
                >
                  {item.shortLabel}
                  {active && (
                    <span className="absolute bottom-0 inset-x-3 h-[2px] bg-[#0D5C63] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Desktop Window + Editorial Specification Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Desktop Showcase Frame */}
          <div className="lg:col-span-8 rounded-2xl bg-[#FAF9F6] border border-[#E2E0D8] overflow-hidden shadow-clinical-lg">
            {/* Minimal App Window Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#F3F2EC] border-b border-[#E4E2DA]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D1CFC7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D1CFC7]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#D1CFC7]" />
                <span className="ml-2 text-xs font-mono-tech text-[#52626B]">
                  Fluxo CAD Desktop — {activeScreen.label}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white hover:bg-[#FAF9F6] border border-[#DDDAD0] text-[11px] font-medium text-[#102027] transition cursor-pointer"
              >
                <Maximize2 className="w-3 h-3 text-[#0D5C63]" />
                Ampliar
              </button>
            </div>

            {/* Real Screenshot Image */}
            <div
              onClick={() => setLightboxOpen(true)}
              className="relative group cursor-zoom-in bg-[#F3F2EC] aspect-[16/10] overflow-hidden"
            >
              <img
                key={currentImg}
                src={currentImg}
                alt={`Tela real do sistema Fluxo CAD — ${activeScreen.label}`}
                className="w-full h-full object-cover object-top block transition duration-500 group-hover:scale-[1.01]"
                decoding="async"
              />
              <div className="absolute inset-0 bg-[#102027]/0 group-hover:bg-[#102027]/12 transition flex items-end justify-end p-4">
                <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 border border-[#E2E0D8] text-xs font-medium text-[#102027] shadow-sm">
                  <ZoomIn className="w-3.5 h-3.5 text-[#0D5C63]" />
                  Inspecionar em tela cheia
                </span>
              </div>
            </div>
          </div>

          {/* Editorial Description Column */}
          <div className="lg:col-span-4 space-y-6 lg:pt-2">
            <div className="space-y-2.5">
              <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B08952] font-medium">
                {activeScreen.category}
              </div>
              <h3 className="text-2xl font-bold text-[#102027] leading-snug">
                {activeScreen.title}
              </h3>
              <p className="text-sm text-[#52626B] leading-relaxed">{activeScreen.description}</p>
            </div>

            {/* Clean Architectural Specs */}
            <div className="grid grid-cols-3 gap-3 py-4 border-y border-[#E6E4DC]">
              {activeScreen.specs.map((s) => (
                <div key={s.label}>
                  <div className="font-mono-tech text-xs font-semibold text-[#0D5C63]">
                    {s.value}
                  </div>
                  <div className="text-[11px] text-[#6B7C85] mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Feature Checklist */}
            <ul className="space-y-3">
              {activeScreen.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2.5 text-sm text-[#31424B]">
                  <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Clean Filmstrip Thumbnails */}
        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {REAL_SCREENS.map((item) => {
            const active = item.id === activeScreen.id;
            const thumb = previewMode === 'light' ? item.lightImage : item.darkImage;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`group rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                  active
                    ? 'border-[#0D5C63] ring-2 ring-[#0D5C63]/15 bg-white'
                    : 'border-[#E6E4DC] bg-[#FAF9F6] opacity-80 hover:opacity-100 hover:border-[#C7C4B9]'
                }`}
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#F3F2EC]">
                  <img
                    src={thumb}
                    alt={item.shortLabel}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition duration-300"
                    decoding="async"
                  />
                </div>
                <div
                  className={`px-2 py-1.5 text-[11px] truncate ${
                    active ? 'font-semibold text-[#0D5C63]' : 'font-medium text-[#52626B]'
                  }`}
                >
                  {item.shortLabel}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#102027]/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-w-6xl w-full rounded-2xl overflow-hidden bg-white border border-[#E2E0D8] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#ECEAE3] bg-[#FAF9F6]">
              <div>
                <div className="text-sm font-bold text-[#102027]">{activeScreen.label}</div>
                <div className="text-xs text-[#52626B]">
                  Captura real ({previewMode === 'light' ? 'Dia Clássico' : 'Modo Noturno CAD'})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-2 rounded-lg hover:bg-[#ECEAE3] text-[#52626B] hover:text-[#102027] cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-[82vh] overflow-auto">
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
