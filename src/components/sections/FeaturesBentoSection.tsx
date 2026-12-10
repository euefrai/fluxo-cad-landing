import {
  Activity,
  BarChart3,
  Building2,
  FolderSync,
  Kanban,
  Palette,
  QrCode,
  RefreshCw,
  Shield,
  Timer,
  Users,
  Wifi,
} from 'lucide-react';

const BENTO_FEATURES = [
  {
    span: 'lg:col-span-6',
    icon: FolderSync,
    accent: 'cyan',
    tag: 'Integração Nativa Exocad',
    title: 'Leitor Automático de Projetos .dentalProject (XML)',
    description:
      'Aponte sua pasta do Exocad uma única vez. Assim que um caso é salvo, o Fluxo CAD identifica automaticamente paciente, clínica/doutor, dentes ativos no odontograma FDI, escala VITA, material e sugere o serviço sem redigitação.',
    bullets: [
      'Detecta Zircônia, E-max, PMMA, Titânio, Co-Cr e Resina 3D',
      'Mapeia automaticamente Coroa, Lente, Protocolo, Guia e Placa',
      'Notificação instantânea na bandeja do Windows ao salvar STL',
    ],
  },
  {
    span: 'lg:col-span-6',
    icon: Kanban,
    accent: 'emerald',
    tag: 'Produção CAD & Rentabilidade',
    title: 'Fluxo Kanban 5 Etapas + Cronômetro R$/Hora',
    description:
      'Acompanhe cada caso de Recebido/STL até Finalizado. Inicie o cronômetro durante o desenho no Exocad para descobrir exatamente quanto cada cliente e tipo de prótese rende por hora trabalhada.',
    bullets: [
      'Etapas: Recebido/STL → Desenhando → Aprovação → Fresagem/3D → Finalizado',
      'Controle de repetições com causa raiz (Clínica, CAD ou Fresagem)',
      'Classificação completa por tags: Doutor, Clínica e Laboratório',
    ],
  },
  {
    span: 'lg:col-span-4',
    icon: QrCode,
    accent: 'emerald',
    tag: 'Fechamento Sem Atrito',
    title: 'Folha de Fechamento + QR Code PIX Nativo',
    description:
      'Ciclos semanais, quinzenais ou mensais por cliente com tabela de preços personalizada, descontos, QR Code PIX padrão Banco Central e disparo em 1 clique no WhatsApp ou Gmail.',
    bullets: ['QR Code BR Code automático', 'Alertas de vencimento no topo do app'],
  },
  {
    span: 'lg:col-span-4',
    icon: BarChart3,
    accent: 'cyan',
    tag: 'BI & Performance',
    title: 'Radar de Oscilação, DRE Real & Comissões',
    description:
      'Saiba quem aumentou ou caiu o volume nos últimos 7/30 dias, calcule comissões percentuais de toda a equipe de cadistas e acompanhe seu Lucro Líquido Real descontando custos fixos.',
    bullets: ['Ranking de clínicas, doutores e cadistas', 'Projeção automática de meta mensal'],
  },
  {
    span: 'lg:col-span-4',
    icon: Palette,
    accent: 'violet',
    tag: 'White-Label Multi-Tenant',
    title: 'Sua Marca, 10 Paletas & 5 Superfícies CAD',
    description:
      'Cadastre sua logomarca, CNPJ, chave PIX e escolha qualquer cor HEX ou 10 paletas executivas — incluindo Azul Profundo CAD, Noite Grafite, OLED Preto Puro e Papel Quente.',
    bullets: ['Modo Privacidade (oculta valores R$)', 'Múltiplas contas/laboratórios no mesmo PC'],
  },
  {
    span: 'lg:col-span-4',
    icon: Wifi,
    accent: 'cyan',
    tag: 'Rede Local Instantânea',
    title: 'Desktop Nativo + Acesso Wi-Fi (LAN)',
    description:
      'Roda nativamente no Windows na bandeja 24/7 com auto-start e libera acesso instantâneo pelo navegador para outros PCs, notebooks, tablets e celulares na mesma rede Wi-Fi.',
    bullets: ['Proteção por PIN de acesso LAN', 'Sincronia em tempo real via SSE'],
  },
  {
    span: 'lg:col-span-4',
    icon: RefreshCw,
    accent: 'emerald',
    tag: 'Infraestrutura Enterprise',
    title: 'Central de Atualizações OTA & Backups',
    description:
      'Receba atualizações do sistema diretamente na estação sem risco ao banco SQLite. Backups locais automáticos, exportação JSON e importador inteligente de planilhas CSV.',
    bullets: ['Importador CSV de clientes e casos', 'Desfazer ações críticas em 1 clique'],
  },
  {
    span: 'lg:col-span-4',
    icon: Timer,
    accent: 'amber',
    tag: 'Velocidade de Bancada',
    title: 'Atalhos Globais, Busca Ctrl+K & Calculadora',
    description:
      'Feito para quem passa horas no Exocad: calculadora flutuante de orçamentos (Alt+C), busca global instantânea (/), modo foco (oculta barras) e agenda visual unificada.',
    bullets: ['Atalhos Alt+1 a Alt+9 para abas', 'Resumo diário formatado p/ WhatsApp'],
  },
];

const ACCENT_MAP: Record<string, { bg: string; border: string; icon: string; pill: string }> = {
  cyan: {
    bg: 'bg-cyan-500/10',
    border: 'border-cyan-500/25',
    icon: 'text-cyan-400',
    pill: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
  },
  emerald: {
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/25',
    icon: 'text-emerald-400',
    pill: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  },
  violet: {
    bg: 'bg-violet-500/10',
    border: 'border-violet-500/25',
    icon: 'text-violet-400',
    pill: 'text-violet-300 bg-violet-500/10 border-violet-500/25',
  },
  amber: {
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/25',
    icon: 'text-amber-400',
    pill: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
  },
};

export function FeaturesBentoSection() {
  return (
    <section
      id="funcionalidades"
      className="relative py-24 sm:py-28 border-t border-slate-800/70 bg-slate-950/35"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-14">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono-tech uppercase tracking-wider bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
            <Activity className="w-3.5 h-3.5" />
            Engenharia Completa de Ponta a Ponta
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Cada funcionalidade construída para a{' '}
            <span className="text-gradient-cad">rotina real de prótese digital</span>
          </h2>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Chega de planilhas soltas, cadernos de bancada e cobranças esquecidas no WhatsApp. O
            Fluxo CAD conecta o Exocad ao seu caixa com padrão empresarial.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {BENTO_FEATURES.map((feat) => {
            const Icon = feat.icon;
            const st = ACCENT_MAP[feat.accent] || ACCENT_MAP.cyan;
            return (
              <div
                key={feat.title}
                className={`${feat.span} glass-panel glass-card-hover rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className={`w-11 h-11 rounded-2xl ${st.bg} border ${st.border} flex items-center justify-center`}
                    >
                      <Icon className={`w-5 h-5 ${st.icon}`} />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-mono-tech uppercase tracking-wider border ${st.pill}`}
                    >
                      {feat.tag}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white leading-snug">{feat.title}</h3>
                    <p className="text-sm text-slate-400 mt-2 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2 pt-3 border-t border-slate-800/80">
                  {feat.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-2 text-xs text-slate-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 flex-shrink-0" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Bottom Enterprise Highlight Row */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Users,
              title: 'Multi-Perfil Instantâneo',
              desc: 'De cadista solo a equipe com dezenas de designers e comissões individuais.',
            },
            {
              icon: Building2,
              title: 'Multi-Tenant Real',
              desc: 'Gerencie múltiplos estúdios, marcas ou filiais isoladas na mesma estação.',
            },
            {
              icon: Shield,
              title: 'Licença Segura & LGPD',
              desc: 'Dados clínicos dos pacientes permanecem 100% sob seu controle local.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-3.5 p-5 rounded-2xl bg-slate-900/60 border border-slate-800/80"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-800/90 border border-slate-700/70 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{item.title}</div>
                  <div className="text-xs text-slate-400 mt-1 leading-relaxed">{item.desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
