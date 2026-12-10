import { useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsappUrl } from '@/data/fluxoData';

export function RoiCalculatorSection() {
  const [monthlyCases, setMonthlyCases] = useState(95);
  const [avgTicket, setAvgTicket] = useState(280);
  const [activeClients, setActiveClients] = useState(14);

  const metrics = useMemo(() => {
    const adminHoursSaved = Math.round((monthlyCases * 6 + activeClients * 28) / 60);
    const recoveredMonthly = Math.round(monthlyCases * avgTicket * 0.042);
    const annualUpside = recoveredMonthly * 12;
    return { adminHoursSaved, recoveredMonthly, annualUpside };
  }, [monthlyCases, avgTicket, activeClients]);

  return (
    <section className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#FAF9F6] border border-[#E4E2DA] p-6 sm:p-10 lg:p-12 shadow-clinical">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Sliders Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2.5">
                <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
                  Estimativa de Retorno Operacional
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027]">
                  Calcule o ganho de tempo e caixa na sua bancada.
                </h2>
                <p className="text-sm sm:text-base text-[#52626B] leading-relaxed">
                  Simule o volume mensal do seu estúdio para estimar horas economizadas com
                  fechamentos manuais e receita protegida contra trabalhos esquecidos ou repetições
                  sem controle.
                </p>
              </div>

              <div className="space-y-5 pt-2">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#31424B] font-medium">Trabalhos CAD por mês</span>
                    <span className="font-mono-tech font-semibold text-[#0D5C63]">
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
                    className="clinical-slider w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#31424B] font-medium">Valor médio por trabalho</span>
                    <span className="font-mono-tech font-semibold text-[#0D5C63]">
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
                    className="clinical-slider w-full"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-[#31424B] font-medium">
                      Dentistas, clínicas e laboratórios ativos
                    </span>
                    <span className="font-mono-tech font-semibold text-[#0D5C63]">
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
                    className="clinical-slider w-full"
                  />
                </div>
              </div>
            </div>

            {/* Result Sheet */}
            <div className="lg:col-span-5 rounded-2xl p-6 sm:p-8 bg-white border border-[#E2E0D8] shadow-xs space-y-5">
              <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B08952] font-semibold">
                Projeção Estimada · Fluxo CAD
              </div>

              <div className="divide-y divide-[#ECEAE3]">
                <div className="pb-4">
                  <div className="text-xs text-[#637680]">Tempo administrativo recuperado</div>
                  <div className="text-3xl font-bold font-display text-[#102027] mt-1 tabular-nums">
                    +{metrics.adminHoursSaved} horas
                    <span className="text-sm font-normal text-[#637680] ml-1.5">/ mês</span>
                  </div>
                </div>

                <div className="py-4">
                  <div className="text-xs text-[#637680]">
                    Receita mensal protegida (fechamento e rastreio)
                  </div>
                  <div className="text-3xl font-bold font-display text-[#0D5C63] mt-1 tabular-nums">
                    {metrics.recoveredMonthly.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                      maximumFractionDigits: 0,
                    })}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between text-sm">
                  <span className="text-[#52626B]">Impacto anual estimado</span>
                  <strong className="font-mono-tech text-[#102027]">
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
                  `Olá! Fiz a estimativa no site do Fluxo CAD (${monthlyCases} casos/mês, ${activeClients} clientes) e gostaria de conversar sobre a implantação.`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm transition"
              >
                <MessageCircle className="w-4 h-4" />
                Conversar com a equipe técnica
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
