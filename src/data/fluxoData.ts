export const CONTACT = {
  brandName: 'Fluxo CAD',
  companyName: 'VEXX Web',
  phoneDisplay: '+55 21 98020-2308',
  phoneRaw: '5521980202308',
  telHref: 'tel:+5521980202308',
  whatsappBase: 'https://wa.me/5521980202308',
  instagramHandle: '@vexx_web',
  instagramUrl: 'https://www.instagram.com/vexx_web',
};

export function buildWhatsappUrl(message: string): string {
  return `${CONTACT.whatsappBase}?text=${encodeURIComponent(message)}`;
}

export interface RealScreenItem {
  id: string;
  label: string;
  shortLabel: string;
  badge: string;
  title: string;
  description: string;
  darkImage: string;
  lightImage?: string;
  highlights: string[];
  metrics: Array<{ label: string; value: string }>;
}

export const REAL_SCREENS: RealScreenItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard Executivo',
    shortLabel: 'Visão Geral',
    badge: 'KPIs & Urgências',
    title: 'Bancada de hoje, cobranças a vencer e caixa líquido em uma tela',
    description:
      'Visualize trabalhos Express, prazos do dia, lembretes automáticos de fechamento por WhatsApp/E-mail e indicadores de faturamento bruto e lucro líquido real em tempo real.',
    darkImage: '/screenshots/dashboard-dark.png',
    lightImage: '/screenshots/dashboard-light.png',
    highlights: [
      'Alertas automáticos de vencimento por ciclo (Semanal, Quinzenal, Mensal)',
      'Bancada de Hoje com filtro de Atrasados, Express e Timers Ativos',
      'Resumo diário pronto para envio no WhatsApp em 1 clique',
      'Layout personalizável com Modo Privacidade para telas compartilhadas',
    ],
    metrics: [
      { label: 'Motor Local', value: 'SQLite WAL' },
      { label: 'Latência LAN', value: '< 5 ms' },
      { label: 'Superfícies', value: '5 Temas' },
    ],
  },
  {
    id: 'kanban',
    label: 'Fluxo CAD Kanban',
    shortLabel: 'Kanban 5 Etapas',
    badge: 'Produção Exocad',
    title: 'Controle cada STL do recebimento até a fresagem 5 eixos',
    description:
      'Quadro Kanban pensado para prótese digital com 5 colunas operacionais, cronômetro integrado que calcula seu ganho real por hora (R$/h), tags de origem, cor VITA e dentes FDI.',
    darkImage: '/screenshots/kanban-dark.png',
    lightImage: '/screenshots/kanban-light.png',
    highlights: [
      '5 etapas: Recebido/STL → Desenhando Exocad → Aprovação → Fresagem/3D → Finalizado',
      'Cronômetro por caso com cálculo automático de rentabilidade por hora',
      'Tags coloridas para Doutor, Clínica e Laboratório + prioridades Express/Urgente',
      'Badges instantâneos com elementos FDI, escala VITA e material CAD',
    ],
    metrics: [
      { label: 'Etapas CAD', value: '5 Fases' },
      { label: 'Timer Real', value: 'R$/hora' },
      { label: 'Auto-Import', value: 'Exocad XML' },
    ],
  },
  {
    id: 'fechamento',
    label: 'Fechamento & QR Code PIX',
    shortLabel: 'Fechamento PIX',
    badge: 'Cobrança Automática',
    title: 'Folha de fechamento profissional com QR Code PIX padrão Banco Central',
    description:
      'Gere extratos detalhados por dentista, clínica ou laboratório com descontos, taxas, histórico salvo no SQLite, QR Code PIX instantâneo e envio direto para WhatsApp, Gmail ou PDF.',
    darkImage: '/screenshots/fechamento-dark.png',
    lightImage: '/screenshots/fechamento-light.png',
    highlights: [
      'QR Code PIX BR Code gerado automaticamente no valor exato da folha',
      'Disparo em 1 clique via WhatsApp, E-mail ou impressão/PDF white-label',
      'Tabela de preços personalizada por cliente com atualização em lote',
      'Baixa em lote de todos os trabalhos pendentes do período',
    ],
    metrics: [
      { label: 'PIX Nativo', value: 'BR Code' },
      { label: 'Envio', value: '1 Clique' },
      { label: 'PDF / Print', value: 'White-Label' },
    ],
  },
  {
    id: 'jarvis',
    label: 'J.A.R.V.I.S. IA + Voz',
    shortLabel: 'J.A.R.V.I.S. IA',
    badge: 'IA Multimodal Local',
    title: 'Assistente inteligente com voz "Ei Jarvis", visão de tela e ação real',
    description:
      'Peça por voz, texto ou print do WhatsApp/Exocad: o J.A.R.V.I.S. lê pedidos, cadastra casos, gera planilhas Excel, verifica STLs no PC e consulta seu DRE sem tirar você do Exocad.',
    darkImage: '/screenshots/jarvis-dark.png',
    highlights: [
      'Atalho global no Windows (Ctrl+Shift+Space) e comando de voz "Ei Jarvis"',
      'OCR inteligente de prints do WhatsApp e Exocad (Ctrl+V)',
      'Executa ações reais no banco: widgets financeiros, edição e planilhas',
      '100% privacidade local (Ollama) ou híbrido Gemini + Motor de Voz Triplo',
    ],
    metrics: [
      { label: 'Voz Local', value: '0 MB VRAM' },
      { label: 'Atalho Global', value: 'Ctrl+Shift+Esp' },
      { label: 'Memória IA', value: '3 Camadas' },
    ],
  },
  {
    id: 'odontograma',
    label: 'Odontograma FDI & Cadastro',
    shortLabel: 'Odontograma FDI',
    badge: 'Precisão Clínica',
    title: 'Lançamento técnico completo com Odontograma FDI de 32 dentes',
    description:
      'Selecione dentes individuais ou arcadas completas em segundos, vincule escala VITA (A1–BL4), material CAD, caminho da pasta STL e controle repetições com causa raiz.',
    darkImage: '/screenshots/odontograma-dark.png',
    highlights: [
      'Odontograma FDI interativo completo (11–48) com atalho Arcada Sup./Inf.',
      'Escala VITA completa (A1 a BL4) e materiais (Zircônia, E-max, PMMA, Ti)',
      'Sincroniza automaticamente o preço personalizado de cada cliente',
      'Registro de repetição com causa raiz (Clínica, CAD ou Fresagem)',
    ],
    metrics: [
      { label: 'Odontograma', value: '32 Dentes FDI' },
      { label: 'Escala VITA', value: '18 Cores' },
      { label: 'Materiais', value: '9+ CAD/CAM' },
    ],
  },
  {
    id: 'analytics',
    label: 'BI Financeiro & Meta Mensal',
    shortLabel: 'Analytics & Meta',
    badge: 'Inteligência de Negócio',
    title: 'Evolução de faturamento empilhada, meta mensal e retorno por hora CAD',
    description:
      'Acompanhe o que já entrou no caixa versus valores a receber, projete o fechamento do mês com ritmo diário e identifique seus clientes e serviços mais lucrativos.',
    darkImage: '/screenshots/analytics-dark.png',
    highlights: [
      'Gráfico empilhado Pago × A Receber por Faturamento, Casos ou Elementos',
      'Anel de Meta Mensal com projeção automática de fechamento e ritmo diário',
      'Cálculo de Retorno CAD (R$/h) cruzando cronômetro e valor faturado',
      'Radar de Performance 7d/30d comparando clínicas, doutores e cadistas',
    ],
    metrics: [
      { label: 'Visões', value: 'Dia / Sem / Mês' },
      { label: 'Projeção', value: 'Automática' },
      { label: 'Radar', value: 'Oscilação %' },
    ],
  },
  {
    id: 'equipe',
    label: 'Equipe, Comissões & DRE',
    shortLabel: 'Equipe & DRE',
    badge: 'Lucro Real',
    title: 'Comissionamento automático por cadista e DRE líquido do laboratório',
    description:
      'Calcule automaticamente a comissão percentual de cada CAD designer, lance despesas fixas e variáveis (licenças, discos de zircônia, energia) e veja a margem real do estúdio.',
    darkImage: '/screenshots/equipe-dark.png',
    highlights: [
      'Produção, comissão e margem líquida individualizada por cadista',
      'Gestão completa de despesas fixas, recorrentes e custos de fresagem',
      'Margem líquida real (%) recalculada a cada caso finalizado',
      'Ideal para escalar de cadista solo para laboratório com múltiplos designers',
    ],
    metrics: [
      { label: 'DRE Real', value: 'Automático' },
      { label: 'Comissões', value: 'Por Cadista' },
      { label: 'Despesas', value: '7 Categorias' },
    ],
  },
  {
    id: 'agenda',
    label: 'Agenda & Prazos',
    shortLabel: 'Agenda Visual',
    badge: 'Zero Atrasos',
    title: 'Calendário unificado de entregas CAD, cobranças e lançamentos',
    description:
      'Nunca mais perca uma entrega de protocolo ou data de fechamento. Visualize prazos por dia, vencimentos de cobrança e lance novos casos diretamente na data desejada.',
    darkImage: '/screenshots/agenda-dark.png',
    highlights: [
      'Cores distintas para Prazos de Entrega, Vencimentos e Trabalhos Lançados',
      'Painel lateral diário com resumo financeiro e ação rápida por caso',
      'Indicadores mensais de entregas, atrasos em aberto e valor programado',
      'Acesso direto à folha de fechamento a partir do calendário',
    ],
    metrics: [
      { label: 'Sincronia', value: 'Tempo Real' },
      { label: 'Vencimentos', value: 'Integrados' },
      { label: 'SLA', value: 'Visual' },
    ],
  },
];

export interface DentalServiceItem {
  id: string;
  name: string;
  shortName: string;
  unitPrice: number;
  material: string;
  cadMinutesPerUnit: number;
  category: string;
}

export const DENTAL_3D_SERVICES: DentalServiceItem[] = [
  {
    id: 'lente',
    name: 'Lente de Contato / Faceta',
    shortName: 'Lente / Faceta',
    unitPrice: 135,
    material: 'Dissilicato (E-max)',
    cadMinutesPerUnit: 14,
    category: 'Estética Digital',
  },
  {
    id: 'coroa',
    name: 'Coroa Unitária Anatômica',
    shortName: 'Coroa Zircônia',
    unitPrice: 110,
    material: 'Zircônia Translúcida',
    cadMinutesPerUnit: 12,
    category: 'Prótese Fixa',
  },
  {
    id: 'ponte',
    name: 'Ponte Fixa sobre Implantes',
    shortName: 'Ponte Fixa',
    unitPrice: 98,
    material: 'Zircônia Multicamada',
    cadMinutesPerUnit: 16,
    category: 'Implantes',
  },
  {
    id: 'protocolo',
    name: 'Protocolo Barra + Coroas (Arcada)',
    shortName: 'Protocolo Arcada',
    unitPrice: 145,
    material: 'Zircônia + Ti-Base',
    cadMinutesPerUnit: 18,
    category: 'Alta Complexidade',
  },
];

export interface JarvisScenario {
  id: string;
  tag: string;
  inputMode: 'voz' | 'print' | 'texto';
  command: string;
  actions: Array<{ tool: string; summary: string }>;
  reply: string;
  resultCard: {
    title: string;
    badge: string;
    rows: Array<{ label: string; value: string; accent?: 'cyan' | 'emerald' | 'amber' }>;
  };
}

export const JARVIS_SCENARIOS: JarvisScenario[] = [
  {
    id: 'voice-create',
    tag: 'Comando de Voz "Ei Jarvis"',
    inputMode: 'voz',
    command:
      '"Ei Jarvis, lança 6 lentes de contato E-max cor BL1 nos dentes 13 ao 23 da Dra. Beatriz Alencar para a paciente Mariana Costa, prioridade Express!"',
    actions: [
      { tool: 'lookup_dentist', summary: 'Cliente Dra. Beatriz Alencar (Tabela Personalizada R$ 135/el.)' },
      { tool: 'create_job', summary: 'Caso criado no Kanban • Etapa: Recebido / STL • Odontograma 13–23' },
      { tool: 'tts_speak', summary: 'Confirmação falada em voz neural PT-BR (0 MB VRAM)' },
    ],
    reply:
      'Caso lançado com sucesso! 6 Lentes de Contato em Dissilicato E-max (BL1) nos dentes 13, 12, 11, 21, 22 e 23 para Mariana Costa, vinculado à Dra. Beatriz Alencar no valor total de R$ 810,00 com prioridade Express.',
    resultCard: {
      title: 'Novo Caso Registrado no SQLite',
      badge: 'EXPRESS • 6 ELEM.',
      rows: [
        { label: 'Paciente', value: 'Mariana Costa' },
        { label: 'Odontograma FDI', value: '13, 12, 11, 21, 22, 23', accent: 'cyan' },
        { label: 'Material & Cor', value: 'Dissilicato E-max • BL1' },
        { label: 'Valor Calculado', value: 'R$ 810,00', accent: 'emerald' },
      ],
    },
  },
  {
    id: 'whatsapp-ocr',
    tag: 'Visão de Tela & Print WhatsApp',
    inputMode: 'print',
    command:
      '[Ctrl+V: Print de conversa do WhatsApp com pedido de protocolo 12 elementos + foto da guia clínica] → "Jarvis, lê esse print e monta o orçamento pro Dr. Henrique"',
    actions: [
      { tool: 'vision_ocr_qwen3vl', summary: 'Imagem analisada localmente na GPU (1,1s) — 12 elementos extraídos' },
      { tool: 'generate_quote', summary: 'Orçamento estruturado com tabela do Implante Center Rio' },
    ],
    reply:
      'Li o print da clínica! Extraí automaticamente: Protocolo Superior sobre Implantes (12 elementos, Zircônia Translúcida, Cor A1, Ti-Base Medentika). Orçamento pronto para copiar e responder no WhatsApp.',
    resultCard: {
      title: 'Orçamento Gerado via Visão IA',
      badge: 'OCR LOCAL • 1,1s',
      rows: [
        { label: 'Cliente Detectado', value: 'Dr. Henrique Bastos (Clínica)' },
        { label: 'Serviço Extraído', value: 'Protocolo sobre Implantes (12 el.)', accent: 'cyan' },
        { label: 'Nota Técnica Aplicada', value: 'Ti-Base Medentika • 0.05 mm' },
        { label: 'Total do Orçamento', value: 'R$ 2.670,00', accent: 'emerald' },
      ],
    },
  },
  {
    id: 'dre-pix',
    tag: 'Financeiro, DRE & Fechamento',
    inputMode: 'texto',
    command:
      '"Quem tem fechamento vencendo esta semana e qual o meu lucro líquido real do mês já descontando comissões e despesas?"',
    actions: [
      { tool: 'check_payment_schedules', summary: '3 fechamentos identificados nos próximos 3 dias' },
      { tool: 'compute_dre_summary', summary: 'DRE mensal calculado com comissões + despesas fixas' },
      { tool: 'export_spreadsheet', summary: 'Planilha Excel (.xlsx) pronta para download' },
    ],
    reply:
      'Seu faturamento mensal atual é R$ 15.270,00. Descontando R$ 4.772,50 de comissões da equipe e R$ 2.960,00 de despesas, seu Lucro Líquido Real é R$ 7.537,50 (margem de 49,4%). Há 3 clientes com fechamento próximo somando R$ 6.840,00.',
    resultCard: {
      title: 'Diagnóstico DRE & Cobranças',
      badge: 'MARGEM 49,4%',
      rows: [
        { label: 'Faturamento Mês', value: 'R$ 15.270,00' },
        { label: 'Comissões + Despesas', value: '- R$ 7.732,50', accent: 'amber' },
        { label: 'Lucro Líquido Real', value: 'R$ 7.537,50', accent: 'emerald' },
        { label: 'Fechamentos (72h)', value: '3 folhas • R$ 6.840,00', accent: 'cyan' },
      ],
    },
  },
];

export const FAQ_ITEMS = [
  {
    q: 'O Fluxo CAD integra mesmo com o Exocad sem precisar redigitar tudo?',
    a: 'Sim. O Fluxo CAD possui um monitor nativo de pastas do Exocad (Exocad Watcher) que lê automaticamente arquivos .dentalProject (XML) assim que são salvos, extraindo nome do paciente, dentista/clínica, odontograma FDI com os dentes ativos, cor VITA, material e sugestão de serviço.',
  },
  {
    q: 'Funciona sem internet ou meus dados ficam presos na nuvem de terceiros?',
    a: 'Seus dados ficam 100% no seu computador, em um banco SQLite local ultrarrápido com backups automáticos. Você continua operando normalmente mesmo se a internet cair, garantindo total privacidade dos pacientes e conformidade com a LGPD.',
  },
  {
    q: 'Posso usar em vários computadores, tablets e celulares no laboratório?',
    a: 'Sim! O aplicativo desktop nativo inclui um servidor proxy LAN integrado. Qualquer outro PC, notebook, tablet ou celular conectado ao mesmo Wi-Fi acessa o Fluxo CAD em tempo real pelo navegador (com proteção opcional por PIN de rede), mantendo o Kanban e financeiro sincronizados instantaneamente.',
  },
  {
    q: 'Como funciona o assistente J.A.R.V.I.S. por voz e visão de tela?',
    a: 'Você pode acionar o J.A.R.V.I.S. de qualquer lugar do Windows usando o atalho global Ctrl+Shift+Space (mesmo com o Exocad ou WhatsApp abertos) ou dizendo "Ei Jarvis". Ele aceita comandos de voz (Whisper PT-BR local), texto e prints de tela (Ctrl+V), podendo operar 100% localmente via Ollama ou em modo híbrido com Gemini.',
  },
  {
    q: 'O QR Code PIX na Folha de Fechamento funciona em qualquer banco?',
    a: 'Sim. O Fluxo CAD gera o padrão oficial BR Code (EMVCo / Banco Central) diretamente com sua chave PIX cadastrada e o valor exato da folha de fechamento. O dentista ou clínica só aponta a câmera do banco ou usa o código Copia e Cola enviado no WhatsApp.',
  },
  {
    q: 'Serve tanto para cadista autônomo em home office quanto para grandes laboratórios?',
    a: 'Perfeitamente. O sistema é multi-tenant e modular: cadistas autônomos usam o fluxo enxuto para controlar clientes, tabelas personalizadas e fechamento PIX, enquanto grandes laboratórios ativam gestão completa de equipe, comissões por cadista, DRE líquido, múltiplas marcas White-Label e acesso LAN simultâneo.',
  },
  {
    q: 'Como funcionam as atualizações do sistema e o suporte técnico?',
    a: 'O Fluxo CAD conta com Central de Atualizações OTA (Over-The-Air) integrada: novas melhorias chegam diretamente no app sem apagar seu banco de dados ou configurações. Além disso, nossa equipe da VEXX Web oferece implantação assistida e suporte direto pelo WhatsApp +55 21 98020-2308.',
  },
  {
    q: 'Posso personalizar com a logo e as cores do meu laboratório?',
    a: 'Sim! O modo White-Label permite cadastrar sua logomarca, CNPJ, dados PIX, escolher entre 10 paletas executivas ou qualquer cor HEX personalizada, além de 5 superfícies visuais (Dia Clássico, Papel Quente, Noite Grafite, Azul Profundo CAD e OLED Preto Puro).',
  },
];
