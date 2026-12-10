import { useState } from 'react';
import { CheckCircle2, Crown, Infinity as InfinityIcon, MessageCircle, Sparkles } from 'lucide-react';
import { buildWhatsappUrl } from '@/data/fluxoData';

export function PricingSection() {
  const [annualBilling, setAnnualBilling] = useState(true);

  const plans = [
    {
      name: 'Cadista Solo',
      badge: 'Home Office',
      desc: 'Ideal para cadistas autônomos trabalhando no Exocad com foco em agilidade e cobrança PIX.',
      price: annualBilling ? 79 : 99,
      popular: false,
      features: [
        '1 Cadista titular + clientes ilimitados',
        'Dashboard Diário, Semanal, Mensal e Anual',
        'Folha de Fechamento com QR Code PIX e WhatsApp',
        'Fluxo CAD Kanban 5 etapas + Cronômetro',
        'Tabelas personalizadas por dentista e Odontograma FDI',
        'Leitor automático de projetos Exocad (.dentalProject)',
      ],
    },
    {
      name: 'Lab Pro',
      badge: 'Mais Escolhido',
      desc: 'Para estúdios digitais e laboratórios em expansão com equipe, comissões e marca própria.',
      price: annualBilling ? 199 : 249,
      popular: true,
      features: [
        'Até 6 Cadistas com cálculo automático de comissões',
        'White-Label completo (Sua Logo, Paleta HEX e CNPJ)',
        'DRE com Lucro Líquido Real e despesas operacionais',
        'Assistente J.A.R.V.I.S. IA Multimodal + Voz PT-BR',
        'Acesso multi-estação na rede Wi-Fi (LAN) com PIN',
        'Suporte prioritário direto via WhatsApp VEXX Web',
      ],
    },
    {
      name: 'Enterprise Lab',
      badge: 'Alta Escala',
      desc: 'Operação completa para grandes laboratórios, múltiplas filiais e fresadoras 5 eixos.',
      price: annualBilling ? 399 : 499,
      popular: false,
      features: [
        'Cadistas, Dentistas, Clínicas e Filiais ilimitados',
        'Multi-tenant para gerenciar diversas marcas no mesmo PC',
        'Implantação assistida + treinamento para a equipe',
        'Central OTA para atualizar todas as estações na rede',
        'Exportação gerencial/planilhas + backup automático',
        'SLA dedicado com a engenharia da VEXX Web',
      ],
    },
  ];

  return (
    <section
      id="planos"
      className="relative py-24 sm:py-28 border-t border-slate-800/70 bg-slate-950/35"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-12">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
            <Crown className="w-3.5 h-3.5" />
            Licenciamento Transparente & Empresarial
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Escolha o formato ideal para o <span className="text-gradient-cad">seu laboratório</span>
          </h2>
          <p className="text-slate-400 text-base sm:text-lg">
            Planos escaláveis com suporte direto da VEXX Web — ou garanta a{' '}
            <strong className="text-emerald-300">Licença Vitalícia</strong> com pagamento único e
            zero mensalidades.
          </p>

          {/* Mensal / Anual Toggle */}
          <div className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-slate-900 border border-slate-800 mt-2">
            <button
              type="button"
              onClick={() => setAnnualBilling(false)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                !annualBilling ? 'bg-white text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Mensal
            </button>
            <button
              type="button"
              onClick={() => setAnnualBilling(true)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                annualBilling ? 'bg-white text-slate-950 shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              Anual
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 font-bold text-[10px]">
                -20%
              </span>
            </button>
          </div>
        </div>

        {/* Highlight Banner: Lifetime License (from real licenseManager.mjs) */}
        <div className="mb-8 rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-cyan-950/60 via-slate-900/95 to-emerald-950/60 border border-cyan-400/35 shadow-xl shadow-cyan-500/10">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-xs font-mono-tech font-semibold">
                <InfinityIcon className="w-4 h-4" />
                LICENÇA VITALÍCIA • SEM MENSALIDADES
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white">
                Fluxo CAD — Plano Vitalício (Pagamento Único)
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Código exclusivo vitalício (<span className="font-mono-tech text-cyan-300">FCAD-XXXX</span>),
                instalação nativa Windows, SQLite local, integração Exocad, J.A.R.V.I.S. IA + Voz e
                atualizações em tempo real via OTA — pague uma única vez via PIX.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-3 flex-shrink-0">
              <div className="text-left lg:text-right">
                <div className="text-xs font-mono-tech uppercase text-slate-400">
                  Pagamento único via PIX
                </div>
                <div className="text-4xl font-bold font-display text-white tabular-nums">
                  R$ 497
                  <span className="text-xs font-normal text-emerald-300 ml-1.5">vitalício</span>
                </div>
              </div>
              <a
                href={buildWhatsappUrl(
                  'Olá! Quero garantir a Licença Vitalícia do Fluxo CAD (R$ 497 pagamento único).'
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-bold text-sm shadow-lg transition whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Garantir Licença Vitalícia
              </a>
            </div>
          </div>
        </div>

        {/* 3 SaaS / Scale Plans Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`relative rounded-3xl p-7 flex flex-col justify-between transition ${
                p.popular
                  ? 'glass-panel border-cyan-400/60 shadow-2xl shadow-cyan-500/15 ring-1 ring-cyan-400/30'
                  : 'glass-panel border-slate-800'
              }`}
            >
              {p.popular && (
                <span className="absolute -top-3.5 left-7 px-3.5 py-1 rounded-full text-[11px] font-mono-tech font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950">
                  {p.badge}
                </span>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-bold text-white">{p.name}</h3>
                  {!p.popular && (
                    <span className="text-[10px] font-mono-tech uppercase px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400">
                      {p.badge}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">{p.desc}</p>

                <div className="my-6 flex items-baseline gap-1.5">
                  <span className="text-4xl font-bold font-display text-white tabular-nums">
                    R$ {p.price}
                  </span>
                  <span className="text-xs text-slate-400">
                    /mês {annualBilling ? '(no plano anual)' : ''}
                  </span>
                </div>

                <ul className="space-y-3 text-sm text-slate-300 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={buildWhatsappUrl(
                  `Olá! Tenho interesse no plano ${p.name} (${annualBilling ? 'Anual' : 'Mensal'} - R$ ${p.price}/mês) do Fluxo CAD. Podemos conversar?`
                )}
                target="_blank"
                rel="noreferrer"
                className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-bold transition ${
                  p.popular
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-800 text-white border border-slate-700'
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
