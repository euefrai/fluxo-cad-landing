import { useState } from 'react';
import { Check, Image as ImageIcon, Keyboard, Mic, Volume2 } from 'lucide-react';
import { FLUXO_AI_SCENARIOS } from '@/data/fluxoData';

export function FluxoAiSection() {
  const [activeScenarioId, setActiveScenarioId] = useState(FLUXO_AI_SCENARIOS[0].id);
  const scenario =
    FLUXO_AI_SCENARIOS.find((s) => s.id === activeScenarioId) || FLUXO_AI_SCENARIOS[0];

  return (
    <section id="fluxo-ai" className="py-24 sm:py-28 bg-[#F7F6F2] border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Editorial Description */}
          <div className="lg:col-span-5 space-y-6">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Assistente Integrado · Fluxo AI
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027] leading-[1.12]">
              Registre casos e consulte o financeiro{' '}
              <span className="font-serif-accent italic font-normal text-[#0D5C63]">
                sem tirar a mão do Exocad
              </span>
              .
            </h2>

            <p className="text-sm sm:text-base text-[#52626B] leading-relaxed">
              Pressione{' '}
              <kbd className="px-2 py-0.5 rounded-md bg-white border border-[#DCDAD1] font-mono-tech text-xs text-[#102027]">
                Ctrl + Shift + Space
              </kbd>{' '}
              em qualquer janela do Windows ou abra o{' '}
              <strong className="font-semibold text-[#102027]">Fluxo AI</strong> dentro do app
              (<kbd className="px-1.5 py-0.5 rounded bg-white border border-[#DCDAD1] font-mono-tech text-xs text-[#102027]">Ctrl + K</kbd>).
              Com três perfis (<strong className="font-semibold text-[#102027]">Fluxo, Luna e Marcos</strong>),
              ele aceita comandos de voz em português, lê prints colados com Ctrl+V, localiza STLs
              no PC e executa ações reais no banco local.
            </p>

            <div className="divide-y divide-[#E4E2DA] border-y border-[#E4E2DA] pt-1">
              {[
                {
                  title: 'Voz neural e Whisper-Base PT-BR (0 MB VRAM)',
                  desc: 'Transcrição Whisper local na CPU e vozes PT-BR (Neural HD, Kokoro offline ou Gemini TTS com chave).',
                },
                {
                  title: 'Leitura de prints colados (Ctrl+V) e tela no desktop',
                  desc: 'Cole uma captura de pedido do WhatsApp para extrair informações e montar orçamentos ou cadastros.',
                },
                {
                  title: 'Ollama local ou sua chave de API externa',
                  desc: 'Roda localmente quando o Ollama está instalado no PC, ou em modo híbrido com sua chave de API (ex.: Gemini), com memória em 3 camadas.',
                },
              ].map((item) => (
                <div key={item.title} className="py-4">
                  <div className="text-sm font-semibold text-[#102027]">{item.title}</div>
                  <div className="text-xs text-[#52626B] mt-1 leading-relaxed">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Interactive Clinical Assistant Preview */}
          <div className="lg:col-span-7 space-y-4">
            {/* Scenario Tabs */}
            <div className="flex flex-wrap gap-2">
              {FLUXO_AI_SCENARIOS.map((sc) => {
                const active = sc.id === scenario.id;
                const Icon =
                  sc.inputMode === 'Voz'
                    ? Mic
                    : sc.inputMode === 'Print / OCR'
                      ? ImageIcon
                      : Keyboard;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveScenarioId(sc.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-[#0D5C63] border-[#0D5C63] text-white'
                        : 'bg-white border-[#E4E2DA] text-[#4A5C65] hover:border-[#0D5C63]/40 hover:text-[#102027]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {sc.tag}
                  </button>
                );
              })}
            </div>

            {/* Clean Porcelain Assistant Window */}
            <div className="bg-white rounded-3xl border border-[#E2E0D8] overflow-hidden shadow-clinical">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#FAF9F6] border-b border-[#ECEAE3]">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#0D5C63]" />
                  <div>
                    <div className="text-xs font-bold text-[#102027]">
                      Fluxo AI · Assistente Operacional
                    </div>
                    <div className="text-[11px] font-mono-tech text-[#6B7C85]">
                      SQLite Local · Comandos de Voz · Voz Neural PT-BR
                    </div>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F0F7F7] border border-[#D4E6E7] text-[11px] font-mono-tech text-[#0D5C63]">
                  <Volume2 className="w-3.5 h-3.5" />
                  {scenario.inputMode}
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                {/* User Input */}
                <div className="p-4 rounded-2xl bg-[#F4F8F8] border border-[#DCEAEA]">
                  <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#0D5C63] mb-1">
                    Comando recebido
                  </div>
                  <p className="text-sm text-[#102027] leading-relaxed font-medium">
                    {scenario.command}
                  </p>
                </div>

                {/* Executed Real Actions */}
                <div className="space-y-1.5">
                  {scenario.steps.map((step) => (
                    <div
                      key={step}
                      className="flex items-center gap-2 text-xs text-[#4A5C65] px-1"
                    >
                      <Check className="w-3.5 h-3.5 text-[#0D5C63] flex-shrink-0" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>

                {/* Assistant Output + Structured Record */}
                <div className="rounded-2xl p-5 bg-[#FAF9F6] border border-[#E6E4DC] space-y-4">
                  <p className="text-sm text-[#102027] leading-relaxed">{scenario.reply}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E6E4DC]">
                    {scenario.summary.map((row) => (
                      <div
                        key={row.label}
                        className="p-3 rounded-xl bg-white border border-[#ECEAE3]"
                      >
                        <div className="font-mono-tech text-[10px] uppercase text-[#6B7C85]">
                          {row.label}
                        </div>
                        <div className="text-xs font-semibold text-[#102027] mt-0.5">
                          {row.value}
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
    </section>
  );
}
