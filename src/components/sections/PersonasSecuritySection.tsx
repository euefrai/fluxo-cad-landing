import {
  Building2,
  Database,
  HardDriveDownload,
  KeyRound,
  Laptop,
  Lock,
  Network,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const PERSONAS = [
  {
    icon: Laptop,
    tag: 'Home Office & Autônomo',
    title: 'Cadistas Exocad Solo',
    desc: 'Organize clientes com tabelas personalizadas, cronometre quanto ganha por hora no Exocad e cobre em 1 clique com QR Code PIX no WhatsApp.',
    highlights: [
      'Leitura automática de pastas .dentalProject',
      'Folha semanal/quinzenal com PIX instantâneo',
      'J.A.R.V.I.S. por voz enquanto você desenha',
    ],
  },
  {
    icon: Sparkles,
    tag: 'Design Centers & Equipes',
    title: 'Estúdios de Prótese Digital',
    desc: 'Centralize múltiplos cadistas na rede Wi-Fi, automatize o cálculo de comissões por designer e acompanhe o DRE líquido sem planilhas.',
    highlights: [
      'Até 6+ cadistas com margem individual',
      'White-Label com sua logomarca e paleta',
      'Radar de oscilação de clínicas e doutores',
    ],
  },
  {
    icon: Building2,
    tag: 'Alta Produção & 5 Eixos',
    title: 'Laboratórios Enterprise',
    desc: 'Gerencie fresadoras 5 eixos, impressão 3D, múltiplas marcas/unidades, controle rigoroso de repetições e entregas Express sem atrasos.',
    highlights: [
      'Multi-tenant para filiais e marcas próprias',
      'Controle de causa raiz de retrabalhos',
      'Acesso simultâneo em PCs e tablets na LAN',
    ],
  },
];

const SECURITY_PILLARS = [
  {
    icon: Database,
    title: 'SQLite 3 Local (WAL)',
    desc: 'Seus registros, pacientes e histórico financeiro moram no seu próprio computador — sem mensalidade oculta de banco em nuvem.',
  },
  {
    icon: Lock,
    title: 'Privacidade Total & LGPD',
    desc: 'Modo Privacidade oculta cifras em tela compartilhada, e a IA local (Ollama) processa prints sem enviar dados clínicos para fora.',
  },
  {
    icon: Network,
    title: 'PIN de Segurança LAN',
    desc: 'Compartilhe o acesso com estações da equipe no Wi-Fi local protegendo o painel com PIN exclusivo de rede.',
  },
  {
    icon: HardDriveDownload,
    title: 'Backups & Atualizações OTA',
    desc: 'Backups automáticos locais, exportação JSON instantânea e Central OTA que atualiza o app preservando 100% dos seus dados.',
  },
];

export function PersonasSecuritySection() {
  return (
    <section className="relative py-24 sm:py-28 border-t border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Personas */}
        <div>
          <div className="max-w-2xl space-y-3 mb-10">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
              <KeyRound className="w-3.5 h-3.5" />
              Feito para Escalar com Você
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Do cadista solo ao laboratório com fresadoras 5 eixos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PERSONAS.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="glass-panel glass-card-hover rounded-3xl p-7 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-11 h-11 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center">
                        <Icon className="w-5 h-5 text-cyan-400" />
                      </div>
                      <span className="text-[10px] font-mono-tech uppercase px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
                        {p.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">{p.title}</h3>
                      <p className="text-sm text-slate-400 mt-2 leading-relaxed">{p.desc}</p>
                    </div>
                  </div>

                  <ul className="space-y-2 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>

        {/* Enterprise Security & Architecture */}
        <div className="rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-slate-900/90 via-[#071022] to-slate-950 border border-slate-800">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-mono-tech uppercase text-emerald-300 mb-2">
                <ShieldCheck className="w-4 h-4" />
                Arquitetura Local-First & Segurança Empresarial
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white">
                Velocidade de aplicativo nativo. Controle total dos seus dados.
              </h3>
            </div>
            <div className="text-xs font-mono-tech text-slate-400 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 self-start">
              Windows 10/11 Nativo • Electron + Node + SQLite
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {SECURITY_PILLARS.map((sec) => {
              const Icon = sec.icon;
              return (
                <div
                  key={sec.title}
                  className="p-5 rounded-2xl bg-slate-950/75 border border-slate-800/90 space-y-2.5"
                >
                  <Icon className="w-5 h-5 text-cyan-400" />
                  <div className="text-sm font-bold text-white">{sec.title}</div>
                  <p className="text-xs text-slate-400 leading-relaxed">{sec.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
