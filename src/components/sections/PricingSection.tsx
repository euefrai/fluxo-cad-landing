import { Check, Download, MessageCircle, QrCode } from 'lucide-react';
import type {
  CheckoutPublicSettings,
  PlanBillingOption,
} from '@/components/checkout/LifetimeCheckoutModal';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

interface PricingSectionProps {
  checkout?: CheckoutPublicSettings;
  onOpenCheckout?: (plan: PlanBillingOption) => void;
}

const CORE_FEATURES = [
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

function formatBRL(value: number): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function PricingSection({ checkout, onOpenCheckout }: PricingSectionProps) {
  const planTitle = checkout?.planTitle || 'Fluxo CAD — Plano Vitalício';
  const planSubtitle =
    checkout?.planSubtitle ||
    'Pagamento único · Código exclusivo vitalício · Sem mensalidades · Atualizações via OTA';

  const lifetimeEnabled = checkout?.lifetimeEnabled !== false;
  const lifetimePrice = Number.isFinite(checkout?.lifetimePrice)
    ? Number(checkout?.lifetimePrice)
    : 497;

  const monthlyEnabled = Boolean(checkout?.monthlyEnabled);
  const monthlyPrice = Number.isFinite(checkout?.monthlyPrice)
    ? Number(checkout?.monthlyPrice)
    : 97;
  const monthlyTitle = checkout?.monthlyTitle || 'Plano Mensal';

  const annualEnabled = Boolean(checkout?.annualEnabled);
  const annualPrice = Number.isFinite(checkout?.annualPrice)
    ? Number(checkout?.annualPrice)
    : 897;
  const annualTitle = checkout?.annualTitle || 'Plano Anual';

  const subscriptionCards: Array<{
    id: PlanBillingOption;
    title: string;
    tag: string;
    price: number;
    period: string;
    desc: string;
  }> = [];

  if (monthlyEnabled) {
    subscriptionCards.push({
      id: 'monthly',
      title: monthlyTitle,
      tag: 'Recorrente · 30 dias',
      price: monthlyPrice,
      period: '/mês via PIX',
      desc: 'Acesso completo a todos os módulos implementados no Fluxo CAD com renovação mensal.',
    });
  }

  if (annualEnabled) {
    subscriptionCards.push({
      id: 'annual',
      title: annualTitle,
      tag: 'Acesso · 12 meses',
      price: annualPrice,
      period: '/ano via PIX',
      desc: 'Licença anual com todos os módulos atuais, suporte direto e atualizações OTA no período.',
    });
  }

  return (
    <section id="planos" className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl space-y-3 mb-12">
          <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
            Licenciamento na Fase Beta Aberta
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
            Acesso completo e transparente,{' '}
            <span className="font-serif-accent italic font-normal text-[#0D5C63]">
              no formato que preferir
            </span>
            .
          </h2>
          <p className="text-[#52626B] text-base leading-relaxed">
            Todos os formatos liberam os mesmos módulos reais já construídos no aplicativo desktop
            Fluxo CAD. Antes de adquirir, você pode conversar direto com a equipe e agendar uma
            demonstração ao vivo.
          </p>
        </div>

        {/* Lifetime Highlight Card */}
        {lifetimeEnabled && (
          <div className="mb-8 rounded-3xl bg-[#0D2B30] text-white p-7 sm:p-9 shadow-clinical space-y-7">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-white/12">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4B07A] font-semibold">
                    Licença Vitalícia · Pagamento Único via PIX
                  </span>
                  <span className="font-mono-tech text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-[#E6EFF0] border border-white/15">
                    Fase Beta Aberta
                  </span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white">{planTitle}</h3>
                <p className="text-sm text-[#BDD0D3]">{planSubtitle}</p>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 flex-shrink-0">
                <div className="lg:text-right">
                  <div className="text-4xl font-bold font-display text-white tabular-nums">
                    R$ {formatBRL(lifetimePrice)}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#D4B07A]">
                    valor único · sem mensalidades
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {onOpenCheckout ? (
                    <button
                      type="button"
                      onClick={() => onOpenCheckout('lifetime')}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#0D2B30] font-bold text-sm transition cursor-pointer whitespace-nowrap"
                    >
                      <QrCode className="w-4 h-4 text-[#0D5C63]" />
                      Adquirir via PIX
                    </button>
                  ) : (
                    <a
                      href={buildWhatsappUrl(
                        `Olá! Quero informações para adquirir o ${planTitle} (R$ ${formatBRL(lifetimePrice)}).`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#0D2B30] font-bold text-sm transition whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 text-[#0D5C63]" />
                      Adquirir via WhatsApp
                    </a>
                  )}
                  <a
                    href={buildWhatsappUrl(
                      `Olá! Quero agendar uma demonstração do Fluxo CAD antes de adquirir.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-sm transition whitespace-nowrap"
                  >
                    <MessageCircle className="w-4 h-4 text-[#D4B07A]" />
                    Agendar demo
                  </a>
                </div>
              </div>
            </div>

            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3 text-xs sm:text-[13px] text-[#DFEAEB]">
              {CORE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#D4B07A] flex-shrink-0 mt-0.5" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            {checkout?.installerUrl && (
              <div className="pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-[11px] text-[#9AB6BA] leading-relaxed">
                  Já possui código? Baixe o instalador Windows. No 1º aviso azul do SmartScreen
                  (Beta), clique em <strong className="text-white">Mais informações</strong> →{' '}
                  <strong className="text-white">Executar assim mesmo</strong>.
                </p>
                <a
                  href={checkout.installerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs transition whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#D4B07A]" />
                  Baixar FluxoCAD-Setup.exe (v{checkout.installerVersion})
                </a>
              </div>
            )}
          </div>
        )}

        {/* Secondary Synced Billing Options (Monthly / Annual from Cloud Admin) + Direct Demo */}
        <div
          className={`grid grid-cols-1 ${
            subscriptionCards.length === 2
              ? 'lg:grid-cols-3'
              : subscriptionCards.length === 1
                ? 'lg:grid-cols-2'
                : ''
          } gap-6`}
        >
          {subscriptionCards.map((card) => (
            <div
              key={card.id}
              className="rounded-3xl bg-white border border-[#E4E2DA] p-7 flex flex-col justify-between gap-6 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-bold text-[#102027]">{card.title}</h3>
                  <span className="font-mono-tech text-[10px] uppercase px-2.5 py-1 rounded-md bg-[#F4F3EE] text-[#52626B] border border-[#E4E2DA] font-semibold">
                    {card.tag}
                  </span>
                </div>
                <p className="text-xs text-[#52626B] leading-relaxed">{card.desc}</p>
                <div className="pt-3 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold font-display text-[#102027] tabular-nums">
                    R$ {formatBRL(card.price)}
                  </span>
                  <span className="text-xs text-[#637680]">{card.period}</span>
                </div>
              </div>

              {onOpenCheckout ? (
                <button
                  type="button"
                  onClick={() => onOpenCheckout(card.id)}
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FAF9F6] hover:bg-[#F0EFE9] text-[#102027] border border-[#DCDAD1] font-semibold text-sm transition cursor-pointer"
                >
                  <QrCode className="w-4 h-4 text-[#0D5C63]" />
                  Selecionar {card.title}
                </button>
              ) : (
                <a
                  href={buildWhatsappUrl(
                    `Olá! Tenho interesse no ${card.title} (R$ ${formatBRL(card.price)}) do Fluxo CAD.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#FAF9F6] hover:bg-[#F0EFE9] text-[#102027] border border-[#DCDAD1] font-semibold text-sm transition"
                >
                  <MessageCircle className="w-4 h-4 text-[#0D5C63]" />
                  Contratar {card.title}
                </a>
              )}
            </div>
          ))}

          {/* Honest Pioneer Beta Demo Card */}
          <div className="rounded-3xl bg-[#FAF9F6] border border-[#E4E2DA] p-7 flex flex-col justify-between gap-6">
            <div className="space-y-2.5">
              <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#8A6838] font-semibold">
                Fase Beta Aberta · Demonstração
              </div>
              <h3 className="text-xl font-bold text-[#102027]">
                Quer ver o sistema ao vivo antes de decidir?
              </h3>
              <p className="text-xs sm:text-sm text-[#52626B] leading-relaxed">
                Mostramos o aplicativo real funcionando na prática, explicamos o que já está pronto
                na Beta e tiramos suas dúvidas sobre Exocad, rede LAN e Fluxo AI.
              </p>
            </div>

            <a
              href={buildWhatsappUrl(
                'Olá! Quero agendar uma demonstração ao vivo do Fluxo CAD na Fase Beta Aberta.'
              )}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
            >
              <MessageCircle className="w-4 h-4" />
              Agendar via WhatsApp ({CONTACT.phoneDisplay})
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
