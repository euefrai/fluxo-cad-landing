import { Check, ShieldCheck } from 'lucide-react';

const PROFILES = [
  {
    tag: 'Home Office',
    title: 'Cadistas Autônomos',
    desc: 'Organize clientes com tabelas próprias, cronometre o tempo gasto em cada projeto Exocad e envie folhas com QR Code PIX em segundos.',
    items: [
      'Leitura automática de pastas .dentalProject',
      'Folha semanal ou quinzenal via WhatsApp',
      'Comandos de voz sem sair do desenho',
    ],
  },
  {
    tag: 'Equipe & Comissões',
    title: 'Estúdios de Prótese Digital',
    desc: 'Sincronize vários designers na mesma rede Wi-Fi, calcule comissões individuais automaticamente e visualize a margem real de cada caso.',
    items: [
      'Comissionamento por cadista e DRE mensal',
      'Identidade visual própria (White-Label)',
      'Radar de variação de demanda por clínica',
    ],
  },
  {
    tag: 'Alta Produção',
    title: 'Laboratórios & Fresagem 5 Eixos',
    desc: 'Controle protocolos, lentes, guias cirúrgicos e placas em escala, reduzindo atrasos e rastreando a origem de cada repetição.',
    items: [
      'Múltiplas contas e unidades isoladas',
      'Acesso simultâneo em PCs e tablets (LAN)',
      'Implantação assistida e atualização OTA',
    ],
  },
];

const SECURITY_ITEMS = [
  {
    title: 'Banco SQLite 3 local',
    desc: 'Todos os pacientes, trabalhos e histórico financeiro ficam no seu computador, sem dependência de nuvem de terceiros.',
  },
  {
    title: 'Privacidade e LGPD',
    desc: 'Modo Privacidade oculta cifras em tela compartilhada, e modelos locais permitem usar IA sem enviar dados clínicos para fora.',
  },
  {
    title: 'Acesso LAN com PIN',
    desc: 'Libere o acesso para outros computadores e tablets no laboratório protegendo o painel com PIN de segurança.',
  },
  {
    title: 'Backups e Central OTA',
    desc: 'Rotina automática de backup local, exportação JSON instantânea e atualizações OTA que preservam integralmente seus dados.',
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
              Estrutura Escalável
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027] leading-tight">
              Do cadista independente ao laboratório de alta demanda.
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

        {/* Local-First Clinical Governance Strip */}
        <div className="bg-white rounded-3xl border border-[#DCE6E7] p-7 sm:p-10 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#ECEAE3]">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-wider text-[#0D5C63] font-medium mb-2">
                <ShieldCheck className="w-4 h-4" />
                Arquitetura Local-First & Segurança Clínica
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#102027]">
                Seus dados clínicos sob sua guarda — com velocidade nativa.
              </h3>
            </div>
            <div className="font-mono-tech text-xs text-[#52626B] px-3 py-1.5 rounded-lg bg-[#F7F6F2] border border-[#E4E2DA] self-start">
              Windows 10/11 · Electron + SQLite WAL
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
