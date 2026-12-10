import { Check, MessageCircle, QrCode } from 'lucide-react';
import type { CheckoutPublicSettings } from '@/components/checkout/LifetimeCheckoutModal';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

interface PricingSectionProps {
  checkout?: CheckoutPublicSettings;
  onOpenCheckout?: () => void;
}

const LIFETIME_FEATURES = [
  'Código exclusivo vinculado ao computador (padrão FCAD-XXXX)',
  'Aplicativo desktop Windows nativo (Electron) + servidor local na rede Wi-Fi (LAN)',
  'Banco SQLite local com até 25 backups automáticos, exportação JSON e importação CSV',
  'Monitor de pasta Exocad (.dentalProject XML) + Kanban 5 etapas com cronômetro R$/h',
  'Odontograma FDI 2D (32 dentes), escala VITA e tabelas personalizadas por cliente',
  'Folha de fechamento com QR Code PIX (BR Code), impressão/PDF e abertura no WhatsApp/Gmail',
  'Gestão de equipe, comissões por cadista, despesas (7 categorias) e lucro líquido (DRE)',
  'White-Label multi-tenant (logotipo, 10 paletas + HEX, 5 superfícies e Modo Privacidade)',
  'Fluxo AI (perfis Fluxo, Luna e Marcos) com voz local (0 MB VRAM), prints e planilhas .xls/CSV',
  'Recebimento de atualizações da Beta via Central OTA mantendo o banco preservado',
];

const BETA_ACCESS_POINTS = [
  'Demonstração ao vivo mostrando os módulos reais em funcionamento antes de decidir',
  'Acompanhamento direto na configuração da pasta Exocad, rede LAN e tabela de preços',
  'Canal direto via WhatsApp com a VEXX Web para reportar bugs e sugerir melhorias',
  'Transparência total sobre o que já está pronto hoje e o que segue em evolução na Beta',
];

export function PricingSection({ checkout, onOpenCheckout }: PricingSectionProps) {
  const planTitle = checkout?.planTitle || 'Fluxo CAD — Plano Vitalício';
  const planSubtitle =
    checkout?.planSubtitle ||
    'Pagamento único · Código exclusivo vitalício · Sem mensalidades · Atualizações via OTA';
  const lifetimePrice = Number.isFinite(checkout?.lifetimePrice)
    ? Number(checkout?.lifetimePrice)
    : 497;

  const formattedPrice = lifetimePrice.toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(lifetimePrice) ? 0 : 2,
    maximumFractionDigits: 2,
  });

  return (
    <section id="planos" className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl space-y-3 mb-12">
          <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
            Licenciamento na Fase Beta Aberta
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
            Modelo simples e transparente,{' '}
            <span className="font-serif-accent italic font-normal text-[#0D5C63]">
              sem mensalidades surpresa
            </span>
            .
          </h2>
          <p className="text-[#52626B] text-base leading-relaxed">
            Durante a fase Beta aberta, o licenciamento oficial do Fluxo CAD opera no formato de{' '}
            <strong className="font-semibold text-[#102027]">Licença Vitalícia</strong> (pagamento
            único via PIX, sem recorrência). Antes de adquirir, você pode conversar direto com a
            equipe e ver tudo funcionando ao vivo.
          </p>
        </div>

        {/* Honest 2-Column Layout: Real Lifetime License + Beta Demonstration Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Primary Real Implemented License */}
          <div className="lg:col-span-7 rounded-3xl bg-[#0D2B30] text-white p-7 sm:p-9 shadow-clinical flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4B07A] font-semibold">
                  Licença Oficial · Pagamento Único via PIX
                </div>
                <span className="font-mono-tech text-[10px] uppercase px-2.5 py-1 rounded-md bg-white/10 text-[#E6EFF0] border border-white/15">
                  Fase Beta Aberta
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/12">
                <div>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white">{planTitle}</h3>
                  <p className="text-sm text-[#BDD0D3] mt-1.5">{planSubtitle}</p>
                </div>
                <div className="sm:text-right flex-shrink-0">
                  <div className="text-4xl font-bold font-display text-white tabular-nums">
                    R$ {formattedPrice}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#D4B07A]">
                    valor único via PIX
                  </div>
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3 text-xs sm:text-[13px] text-[#DFEAEB]">
                {LIFETIME_FEATURES.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-[#D4B07A] flex-shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              {onOpenCheckout ? (
                <button
                  type="button"
                  onClick={onOpenCheckout}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#0D2B30] font-bold text-sm transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#0D5C63]" />
                  Adquirir Licença Vitalícia via PIX
                </button>
              ) : (
                <a
                  href={buildWhatsappUrl(
                    `Olá! Quero informações para adquirir o ${planTitle} (R$ ${formattedPrice}) na Fase Beta Aberta.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#0D2B30] font-bold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4 text-[#0D5C63]" />
                  Adquirir Licença Vitalícia via WhatsApp
                </a>
              )}
              <a
                href={buildWhatsappUrl(
                  `Olá! Tenho uma dúvida sobre o ${planTitle} (R$ ${formattedPrice}) na Fase Beta Aberta.`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#D4B07A]" />
                Tirar dúvida
              </a>
            </div>
          </div>

          {/* Right Card: Pioneer Beta Demo & Honest Expectations */}
          <div className="lg:col-span-5 rounded-3xl bg-[#FAF9F6] border border-[#E4E2DA] p-7 sm:p-9 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#8A6838] font-semibold">
                Programa de Pioneiros · Demonstração
              </div>
              <h3 className="text-2xl font-bold text-[#102027] leading-snug">
                Quer conhecer primeiro antes de decidir?
              </h3>
              <p className="text-sm text-[#52626B] leading-relaxed">
                Por estarmos em <strong className="text-[#102027]">fase Beta aberta</strong>,
                fazemos questão de conversar diretamente com cada cadista ou laboratório interessado
                para mostrar exatamente o que já funciona hoje e alinhar expectativas reais.
              </p>

              <ul className="space-y-3 pt-3 border-t border-[#E6E4DC] text-sm text-[#31424B]">
                {BETA_ACCESS_POINTS.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-[#E6E4DC]">
              <a
                href={buildWhatsappUrl(
                  'Olá! Quero agendar uma demonstração ao vivo do Fluxo CAD na Fase Beta Aberta.'
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                Agendar demonstração ({CONTACT.phoneDisplay})
              </a>
              <p className="text-[11.5px] text-[#6B7C85] text-center leading-relaxed">
                Sem promessas irreais: mostramos o aplicativo real rodando na prática.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
