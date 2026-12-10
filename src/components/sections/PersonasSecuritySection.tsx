import { Check, ShieldCheck } from 'lucide-react';

const PROFILES = [
  {
    tag: 'Individual',
    title: 'Cadistas Autônomos',
    desc: 'Organize clientes com tabelas próprias, cronometre o tempo de desenho de cada trabalho e gere folhas de fechamento com QR Code PIX.',
    items: [
      'Monitor de pasta Exocad (.dentalProject XML)',
      'Folha semanal, quinzenal ou mensal com QR Code PIX',
      'Comandos de voz e prints via Fluxo AI',
    ],
  },
  {
    tag: 'Equipe & Comissões',
    title: 'Estúdios de Prótese Digital',
    desc: 'Compartilhe o acesso na rede Wi-Fi local entre estações, calcule comissões percentuais por cadista e acompanhe o lucro líquido real.',
    items: [
      'Comissionamento por cadista + cadastro de despesas',
      'White-Label com logotipo, CNPJ e cor personalizada',
      'Radar de oscilação (7d e 30d) por cliente e cadista',
    ],
  },
  {
    tag: 'Múltiplas Contas',
    title: 'Laboratórios & Parceiros',
    desc: 'Gerencie mais de uma conta/marca isolada no mesmo computador, classifique pedidos por Doutor, Clínica ou Laboratório e acompanhe prazos na agenda.',
    items: [
      'Multi-tenant local com alternância rápida de contas',
      'Acesso simultâneo na rede Wi-Fi (LAN) com PIN',
      'Controle de repetições com motivo e causa raiz',
    ],
  },
];

const SECURITY_ITEMS = [
  {
    title: 'Banco SQLite local',
    desc: 'Todos os cadastros, trabalhos e histórico financeiro ficam salvos no arquivo fluxo_cad.sqlite do seu computador.',
  },
  {
    title: 'Privacidade e LGPD',
    desc: 'Modo Privacidade oculta valores em tela compartilhada, e o uso com Ollama/Whisper mantém dados clínicos localmente.',
  },
  {
    title: 'Acesso LAN com PIN',
    desc: 'Libere o painel para outros computadores, tablets ou celulares no mesmo Wi-Fi com proteção opcional por PIN.',
  },
  {
    title: 'Backups e Central OTA',
    desc: 'Mantém até 25 backups locais automáticos, exportação/importação JSON e atualizações OTA que preservam a pasta de dados.',
  },
];

export function PersonasSecuritySection() {
  return (
    <section className="py-24 sm:py-28 bg-[#F2F6F6] border-t border-[#E1EAEA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Profiles */}
        <div>
          <div className="max-w-2xl space-y-3 mb-12">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Perfis Atendidos
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027] leading-tight">
              Do cadista individual ao estúdio com equipe na rede local.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PROFILES.map((p) => (
              <div
                key={p.title}
                className="bg-white rounded-2xl border border-[#DCE6E7] p-7 flex flex-col justify-between gap-6 shadow-xs"
              >
                <div className="space-y-3">
                  <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#B08952] font-semibold">
                    {p.tag}
                  </div>
                  <h3 className="text-xl font-bold text-[#102027]">{p.title}</h3>
                  <p className="text-sm text-[#52626B] leading-relaxed">{p.desc}</p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-[#ECEAE3] text-xs sm:text-[13px] text-[#31424B]">
                  {p.items.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Local-First Governance Strip */}
        <div className="bg-white rounded-3xl border border-[#DCE6E7] p-7 sm:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#ECEAE3]">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-wider text-[#0D5C63] font-medium mb-2">
                <ShieldCheck className="w-4 h-4" />
                Arquitetura Local-First
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#102027]">
                Seus dados clínicos sob sua guarda — rodando localmente no Windows.
              </h3>
            </div>
            <div className="font-mono-tech text-xs text-[#52626B] px-3 py-1.5 rounded-lg bg-[#F7F6F2] border border-[#E4E2DA] self-start">
              Windows · Electron + Node + SQLite
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pt-8">
            {SECURITY_ITEMS.map((sec) => (
              <div key={sec.title} className="space-y-2">
                <div className="text-sm font-bold text-[#102027]">{sec.title}</div>
                <p className="text-xs sm:text-[13px] text-[#52626B] leading-relaxed">{sec.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
