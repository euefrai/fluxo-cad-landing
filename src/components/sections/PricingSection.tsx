import { useState } from 'react';
import { Check, MessageCircle } from 'lucide-react';
import { buildWhatsappUrl } from '@/data/fluxoData';

export function PricingSection() {
  const [annualBilling, setAnnualBilling] = useState(true);

  const plans = [
    {
      name: 'Cadista Solo',
      tag: 'Individual',
      desc: 'Para cadistas autônomos trabalhando em home office no Exocad.',
      price: annualBilling ? 79 : 99,
      popular: false,
      features: [
        '1 cadista titular e clientes ilimitados',
        'Visão geral diária, semanal, mensal e anual',
        'Folha de fechamento com QR Code PIX e WhatsApp',
        'Fluxo CAD Kanban em 5 etapas com cronômetro',
        'Tabelas personalizadas por dentista e Odontograma FDI',
        'Leitura automática de arquivos .dentalProject',
      ],
    },
    {
      name: 'Lab Pro',
      tag: 'Mais contratado',
      desc: 'Para estúdios digitais e laboratórios em crescimento com equipe.',
      price: annualBilling ? 199 : 249,
      popular: true,
      features: [
        'Até 6 cadistas com cálculo automático de comissões',
        'White-Label completo (sua marca, CNPJ e paleta)',
        'DRE líquido com despesas fixas e variáveis',
        'Fluxo AI por voz e leitura de prints',
        'Acesso multi-estação na rede Wi-Fi (LAN) com PIN',
        'Suporte prioritário direto pelo WhatsApp',
      ],
    },
    {
      name: 'Enterprise Lab',
      tag: 'Alta escala',
      desc: 'Para grandes laboratórios, múltiplas filiais e fresadoras 5 eixos.',
      price: annualBilling ? 399 : 499,
      popular: false,
      features: [
        'Cadistas, clientes e unidades ilimitadas',
        'Multi-tenant para múltiplas marcas na mesma estação',
        'Implantação assistida e treinamento da equipe',
        'Central OTA para atualizar todas as estações na rede',
        'Exportação gerencial completa e backups automáticos',
        'Atendimento técnico dedicado pela VEXX Web',
      ],
    },
  ];

  return (
    <section id="planos" className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl space-y-3">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Programa Beta Aberta · Condições de Pioneiro
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
              Entre na{' '}
              <span className="font-serif-accent italic font-normal text-[#0D5C63]">
                Beta aberta
              </span>{' '}
              e ajude a moldar a plataforma.
            </h2>
            <p className="text-[#52626B] text-base">
              Cadistas e laboratórios pioneiros recebem implantação acompanhada, acesso direto à
              engenharia da VEXX Web, todas as atualizações OTA da evolução da Beta e condições
              exclusivas de entrada.
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-xl bg-[#F4F3EE] border border-[#E4E2DA] self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !annualBilling ? 'bg-white text-[#102027] shadow-xs' : 'text-[#52626B]'
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                annualBilling ? 'bg-white text-[#102027] shadow-xs' : 'text-[#52626B]'
              }`}
            >
              Anual
              <span className="px-1.5 py-0.5 rounded bg-[#E7F3F2] text-[#0D5C63] font-bold text-[10px]">
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* Pioneer Beta Program 3-Step Transparency Strip */}
        <div className="mb-8 rounded-2xl bg-[#FAF9F6] border border-[#E4E2DA] p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01 · Implantação assistida',
                text: 'Instalamos e configuramos o Exocad Watcher, rede LAN e tabela de preços junto com sua equipe.',
              },
              {
                step: '02 · Feedback direto na engenharia',
                text: 'Sugestões e ajustes da rotina real de prótese entram com prioridade nas liberações semanais via OTA.',
              },
              {
                step: '03 · Condição de pioneiro travada',
                text: 'Quem entra durante a Fase Beta Aberta garante valores especiais e acesso às evoluções da plataforma.',
              },
            ].map((item, idx) => (
              <div
                key={item.step}
                className={idx > 0 ? 'md:border-l md:border-[#E4E2DA] md:pl-6' : ''}
              >
                <div className="font-mono-tech text-xs font-semibold text-[#8A6838] uppercase tracking-wider">
                  {item.step}
                </div>
                <p className="text-xs sm:text-[13px] text-[#52626B] mt-1.5 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Highlighted Lifetime License Strip (Deep Petrol Clinical Authority) */}
        <div className="mb-8 rounded-3xl bg-[#0D2B30] text-white p-7 sm:p-9 shadow-clinical">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4B07A] font-semibold">
                Condição Exclusiva Beta Aberta · Pagamento Único via PIX
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white">
                Fluxo CAD Vitalício (Pioneiro) — sem mensalidades
              </h3>
              <p className="text-sm text-[#BDD0D3] leading-relaxed">
                Disponível durante a fase Beta aberta: código exclusivo vinculado à sua máquina (
                <span className="font-mono-tech text-white">FCAD-XXXX</span>), aplicativo Windows
                nativo, SQLite local, integração Exocad, Fluxo AI por voz e atualizações OTA
                contínuas da Beta para as próximas versões.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3.5 flex-shrink-0">
              <div className="text-left lg:text-right">
                <div className="font-mono-tech text-[11px] uppercase text-[#9AB6BA]">
                  Valor de pioneiro · único
                </div>
                <div className="text-4xl font-bold font-display text-white tabular-nums">
                  R$ 497
                  <span className="text-xs font-normal text-[#D4B07A] ml-1.5">vitalício</span>
                </div>
              </div>
              <a
                href={buildWhatsappUrl(
                  'Olá! Quero garantir a Licença Vitalícia de Pioneiro na Fase Beta Aberta do Fluxo CAD (R$ 497 pagamento único).'
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FAF9F6] hover:bg-white text-[#0D2B30] font-bold text-sm transition whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#0D5C63]" />
                Garantir vaga de pioneiro
              </a>
            </div>
          </div>
        </div>

        {/* 3 Plans Comparison Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-3xl p-7 flex flex-col justify-between transition ${
                p.popular
                  ? 'bg-[#FAF9F6] border-2 border-[#0D5C63] shadow-clinical'
                  : 'bg-white border border-[#E4E2DA]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-bold text-[#102027]">{p.name}</h3>
                  <span
                    className={`text-[10px] font-mono-tech uppercase px-2.5 py-1 rounded-md font-semibold ${
                      p.popular
                        ? 'bg-[#0D5C63] text-white'
                        : 'bg-[#F4F3EE] text-[#52626B] border border-[#E4E2DA]'
                    }`}
                  >
                    {p.tag}
                  </span>
                </div>
                <p className="text-xs text-[#52626B] mt-2 leading-relaxed">{p.desc}</p>

                <div className="my-6 pb-6 border-b border-[#E6E4DC] flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold font-display text-[#102027] tabular-nums">
                    R$ {p.price}
                  </span>
                  <span className="text-xs text-[#637680]">
                    /mês {annualBilling ? '(cobrança anual)' : ''}
                  </span>
                </div>

                <ul className="space-y-3 text-sm text-[#31424B] mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={buildWhatsappUrl(
                  `Olá! Tenho interesse no plano ${p.name} (${annualBilling ? 'Anual' : 'Mensal'} - R$ ${p.price}/mês) do Fluxo CAD.`
                )}
                target="_blank"
                rel="noreferrer"
                className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition ${
                  p.popular
                    ? 'bg-[#0D5C63] hover:bg-[#094146] text-white'
                    : 'bg-[#FAF9F6] hover:bg-[#F0EFE9] text-[#102027] border border-[#DCDAD1]'
                }`}
              >
                <MessageCircle className="w-4 h-4" />
                Contratar {p.name}
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
