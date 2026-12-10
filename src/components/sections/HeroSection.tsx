import { ArrowRight, Check, Download, MessageCircle, Play } from 'lucide-react';
import { HeroDentalScene } from '@/components/3d/HeroDentalScene';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

interface HeroSectionProps {
  installerUrl?: string;
  installerVersion?: string;
}

export function HeroSection({ installerUrl, installerVersion = '1.0.0' }: HeroSectionProps) {
  return (
    <section className="pt-36 sm:pt-40 pb-16 sm:pb-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
          {/* Left Editorial Column */}
          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono-tech uppercase tracking-[0.14em] font-medium">
              <span className="px-2.5 py-1 rounded-md bg-[#FAF6EE] border border-[#E3D5B9] text-[#8A6838] font-semibold">
                Fase Beta Aberta
              </span>
              <span className="text-[#0D5C63]">
                Desktop Windows & Rede Local (LAN)
              </span>
            </div>

            <h1 className="text-4xl sm:text-5xl xl:text-[56px] font-bold tracking-tight text-[#102027] leading-[1.07]">
              Organização do{' '}
              <span className="font-serif-accent italic font-normal text-[#0D5C63]">Exocad</span>{' '}
              ao fechamento financeiro.
            </h1>

            <p className="text-base sm:text-[17px] text-[#4E5F68] leading-relaxed max-w-xl">
              Em <strong className="font-semibold text-[#102027]">fase Beta aberta</strong> para
              cadistas e laboratórios pioneiros, o{' '}
              <strong className="font-semibold text-[#102027]">Fluxo CAD</strong> é um aplicativo
              desktop para Windows que reúne leitura de arquivos{' '}
              <span className="font-mono-tech text-[15px] text-[#102027]">.dentalProject</span>,
              Kanban em 5 etapas com cronômetro, Odontograma FDI 2D, controle de comissões, folha
              com <strong className="font-semibold text-[#102027]">QR Code PIX</strong> e o
              assistente <strong className="font-semibold text-[#102027]">Fluxo AI</strong>.
            </p>

            {/* Direct Action Buttons */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
              {installerUrl && (
                <a
                  href={installerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0D2B30] hover:bg-[#143d44] text-white font-bold text-sm transition whitespace-nowrap shadow-xs"
                >
                  <Download className="w-4 h-4 text-[#D4B07A] flex-shrink-0" />
                  Baixar Aplicativo Windows (v{installerVersion})
                </a>
              )}

              <a
                href={buildWhatsappUrl(
                  'Olá! Quero conhecer a Fase Beta Aberta do Fluxo CAD e agendar uma demonstração.'
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition whitespace-nowrap shadow-xs"
              >
                <MessageCircle className="w-4 h-4 flex-shrink-0" />
                Participar da Beta Aberta
                <ArrowRight className="w-4 h-4 flex-shrink-0" />
              </a>

              <a
                href="#sistema-real"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#FAF9F6] hover:bg-[#F1EFE9] border border-[#DFDDD4] text-[#102027] font-semibold text-sm transition whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-[#0D5C63] flex-shrink-0" />
                Ver telas reais
              </a>
            </div>
            {installerUrl && (
              <p className="text-[11px] text-[#637680] leading-relaxed">
                Windows 10/11 (64 bits) · Instalador oficial <span className="font-mono-tech">FluxoCAD-Setup-{installerVersion}.exe</span>. No aviso do Windows SmartScreen (Beta), clique em <strong>Mais informações</strong> → <strong>Executar assim mesmo</strong>.
              </p>
            )}

            {/* Quiet Factual Assurances */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs sm:text-[13px] text-[#52626B]">
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#0D5C63]" />
                Funciona offline (SQLite local)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#0D5C63]" />
                Acesso na rede Wi-Fi (LAN)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#0D5C63]" />
                Contato direto: {CONTACT.phoneDisplay}
              </span>
            </div>

            {/* Swiss Architectural Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-6 mt-2 border-t border-[#E6E4DC]">
              {[
                { value: '5 etapas', label: 'Kanban com cronômetro' },
                { value: '32 dentes', label: 'Odontograma FDI no app' },
                { value: 'BR Code', label: 'QR Code PIX na folha' },
                { value: '0 MB VRAM', label: 'Whisper e voz na CPU' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="font-display font-bold text-lg text-[#102027] tracking-tight">
                    {stat.value}
                  </div>
                  <div className="text-xs text-[#637680] mt-0.5 leading-snug">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Bright Ceramic Studio 3D Showcase */}
          <div className="lg:col-span-6">
            <HeroDentalScene />
          </div>
        </div>
      </div>
    </section>
  );
}
