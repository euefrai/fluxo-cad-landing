import { useMemo, useState } from 'react';
import { Calculator, Clock, MessageCircle, TrendingUp } from 'lucide-react';
import { buildWhatsappUrl } from '@/data/fluxoData';

export function RoiCalculatorSection() {
  const [monthlyCases, setMonthlyCases] = useState(95);
  const [avgTicket, setAvgTicket] = useState(280);
  const [activeClients, setActiveClients] = useState(14);

  const metrics = useMemo(() => {
    // Estimated conservative admin + billing + WhatsApp time saved per case & per closing sheet
    const adminHoursSaved = Math.round((monthlyCases * 6 + activeClients * 28) / 60);
    // Typical 3.5% unbilled / forgotten adjustments & untracked repetitions recovered
    const recoveredMonthly = Math.round(monthlyCases * avgTicket * 0.042);
    const annualUpside = recoveredMonthly * 12;
    return { adminHoursSaved, recoveredMonthly, annualUpside };
  }, [monthlyCases, avgTicket, activeClients]);

  return (
    <section className="relative py-24 sm:py-28 border-t border-slate-800/70 bg-slate-950/40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-6 sm:p-10 lg:p-12 border border-cyan-500/20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Sliders */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
                  <Calculator className="w-3.5 h-3.5" />
                  Simulador de Retorno Empresarial (ROI)
                </span>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Quanto seu laboratório deixa na mesa todos os meses?
                </h2>
                <p className="text-sm sm:text-base text-slate-400">
                  Ajuste o volume da sua operação para estimar o tempo de bancada recuperado e o
                  faturamento protegido contra cobranças esquecidas e retrabalhos sem rastreio.
                </p>
              </div>

              <div className="space-y-5 pt-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300 font-medium">Trabalhos CAD / mês</span>
                    <span className="font-mono-tech font-bold text-cyan-300">
                      {monthlyCases} casos
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={450}
                    step={5}
                    value={monthlyCases}
                    onChange={(e) => setMonthlyCases(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300 font-medium">Ticket médio por caso</span>
                    <span className="font-mono-tech font-bold text-cyan-300">
                      {avgTicket.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={60}
                    max={1200}
                    step={20}
                    value={avgTicket}
                    onChange={(e) => setAvgTicket(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300 font-medium">
                      Dentistas, Clínicas e Laboratórios ativos
                    </span>
                    <span className="font-mono-tech font-bold text-cyan-300">
                      {activeClients} clientes
                    </span>
                  </div>
                  <input
                    type="range"
                    min={3}
                    max={80}
                    step={1}
                    value={activeClients}
                    onChange={(e) => setActiveClients(Number(e.target.value))}
                    className="cad-slider w-full"
                  />
                </div>
              </div>
            </div>

            {/* Right Results Card */}
            <div className="lg:col-span-5 rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-slate-900 via-slate-950 to-[#061523] border border-emerald-500/30 space-y-5">
              <div className="text-xs font-mono-tech uppercase tracking-wider text-emerald-300">
                Impacto Estimado com o Fluxo CAD
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">Tempo administrativo economizado</div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono-tech text-cyan-300 mt-0.5">
                      +{metrics.adminHoursSaved}h / mês
                    </div>
                  </div>
                  <Clock className="w-8 h-8 text-cyan-400/70" />
                </div>

                <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/25 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      Receita mensal protegida (PIX + rastreio)
                    </div>
                    <div className="text-2xl sm:text-3xl font-bold font-mono-tech text-emerald-300 mt-0.5">
                      {metrics.recoveredMonthly.toLocaleString('pt-BR', {
                        style: 'currency',
                        currency: 'BRL',
                        maximumFractionDigits: 0,
                      })}
                    </div>
                  </div>
                  <TrendingUp className="w-8 h-8 text-emerald-400/80" />
                </div>

                <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs text-emerald-200 flex items-center justify-between">
                  <span>Projeção anual protegida:</span>
                  <strong className="font-mono-tech text-sm">
                    {metrics.annualUpside.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      maximumFractionDigits: 0,
                    })}
                    /ano
                  </strong>
                </div>
              </div>

              <a
                href={buildWhatsappUrl(
                  `Olá! Fiz a simulação de ROI do Fluxo CAD (${monthlyCases} casos/mês, ${activeClients} clientes) e quero implantar o sistema no meu laboratório.`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                Falar com Consultor Agora
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
