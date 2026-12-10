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
  category: string;
  title: string;
  description: string;
  lightImage: string;
  darkImage: string;
  highlights: string[];
  specs: Array<{ label: string; value: string }>;
}

export const REAL_SCREENS: RealScreenItem[] = [
  {
    id: 'dashboard',
    label: 'Visão Geral Executiva',
    shortLabel: 'Visão Geral',
    category: 'Gestão Diária',
    title: 'Bancada do dia, cobranças a vencer e caixa líquido sem planilhas paralelas.',
    description:
      'A tela inicial reúne urgências da produção, lembretes de fechamento por dentista ou clínica e os resultados de hoje, da semana, do mês e do ano já descontando comissões e custos.',
    lightImage: '/screenshots/dashboard-light.png',
    darkImage: '/screenshots/dashboard-dark.png',
    highlights: [
      'Alertas de fechamento por ciclo (semanal, quinzenal ou mensal) com envio rápido',
      'Bancada de Hoje separando atrasos, entregas do dia, casos Express e timers ativos',
      'Resumo diário pronto para colar no WhatsApp em um clique',
      'Modo Privacidade integrado para ocultar cifras quando há clientes ou visitas por perto',
    ],
    specs: [
      { label: 'Banco local', value: 'SQLite WAL' },
      { label: 'Sincronia LAN', value: 'Tempo real' },
      { label: 'Superfícies', value: '5 temas' },
    ],
  },
  {
    id: 'kanban',
    label: 'Fluxo CAD Kanban',
    shortLabel: 'Kanban CAD',
    category: 'Produção',
    title: 'Acompanhe cada caso do arquivo STL até a fresagem e entrega final.',
    description:
      'Quadro organizado em cinco etapas reais da prótese digital. Cada cartão exibe dentes FDI, escala VITA, material, etiqueta de cliente e um cronômetro que calcula o retorno por hora desenhada.',
    lightImage: '/screenshots/kanban-light.png',
    darkImage: '/screenshots/kanban-dark.png',
    highlights: [
      'Cinco colunas: Recebido / STL, Desenhando Exocad, Aprovação, Fresagem / 3D e Finalizado',
      'Cronômetro individual com cálculo automático de rentabilidade em R$/hora',
      'Classificação visual por Doutor, Clínica ou Laboratório parceiro',
      'Controle de repetições indicando causa raiz (clínica, desenho CAD ou fresagem)',
    ],
    specs: [
      { label: 'Fluxo', value: '5 etapas' },
      { label: 'Métrica', value: 'R$ / hora' },
      { label: 'Importação', value: 'Exocad XML' },
    ],
  },
  {
    id: 'fechamento',
    label: 'Fechamento & QR Code PIX',
    shortLabel: 'Fechamento PIX',
    category: 'Financeiro',
    title: 'Folha de fechamento pronta para envio com QR Code PIX no valor exato.',
    description:
      'Filtre por cliente e período, aplique descontos ou taxas se necessário e gere uma folha limpa com a marca do seu laboratório, QR Code PIX padrão Banco Central e disparo direto para WhatsApp ou e-mail.',
    lightImage: '/screenshots/fechamento-light.png',
    darkImage: '/screenshots/fechamento-dark.png',
    highlights: [
      'QR Code PIX BR Code gerado automaticamente para qualquer aplicativo bancário',
      'Envio formatado via WhatsApp, Gmail, cópia de texto ou impressão em PDF',
      'Tabela de preços individual por dentista com reajuste em lote',
      'Baixa coletiva de trabalhos pendentes com histórico permanente no SQLite',
    ],
    specs: [
      { label: 'Padrão PIX', value: 'BR Code' },
      { label: 'Exportação', value: 'PDF / WhatsApp' },
      { label: 'Identidade', value: 'White-Label' },
    ],
  },
  {
    id: 'odontograma',
    label: 'Odontograma FDI & Cadastro',
    shortLabel: 'Odontograma FDI',
    category: 'Precisão Clínica',
    title: 'Registro técnico em segundos com Odontograma FDI e escala VITA.',
    description:
      'Marque elementos individuais ou arcadas inteiras diretamente no odontograma de 32 dentes, defina material (Zircônia, E-max, PMMA, Resina 3D) e associe o caminho da pasta STL do Exocad.',
    lightImage: '/screenshots/odontograma-light.png',
    darkImage: '/screenshots/odontograma-dark.png',
    highlights: [
      'Odontograma FDI completo (11–48) com seleção rápida de Arcada Superior e Inferior',
      'Escala de cores VITA (A1 a BL4) e catálogo de materiais CAD/CAM',
      'Atualização opcional do preço unitário na tabela personalizada do cliente',
      'Rastreamento dedicado para casos de cortesia e repetição técnica',
    ],
    specs: [
      { label: 'Notação', value: 'FDI 32 dentes' },
      { label: 'Cores', value: 'Escala VITA' },
      { label: 'Materiais', value: '9+ opções' },
    ],
  },
  {
    id: 'analytics',
    label: 'Indicadores & Meta Mensal',
    shortLabel: 'Indicadores',
    category: 'Análise Financeira',
    title: 'Faturamento recebido versus a receber, projeção de fechamento e retorno por hora.',
    description:
      'Compare o realizado com a meta mensal do laboratório, alterne gráficos entre faturamento, quantidade de casos ou elementos produzidos e acompanhe oscilações por cliente.',
    lightImage: '/screenshots/analytics-light.png',
    darkImage: '/screenshots/analytics-dark.png',
    highlights: [
      'Gráfico empilhado Pago × A Receber em visão diária, semanal ou mensal',
      'Anel de meta mensal com cálculo automático do ritmo diário necessário',
      'Indicador de retorno CAD (R$/h) cruzando horas registradas e valor faturado',
      'Radar de performance 7d e 30d para identificar clientes em queda ou crescimento',
    ],
    specs: [
      { label: 'Períodos', value: 'Dia / Sem / Mês' },
      { label: 'Projeção', value: 'Ritmo diário' },
      { label: 'Radar', value: 'Oscilação %' },
    ],
  },
  {
    id: 'equipe',
    label: 'Equipe, Comissões & DRE',
    shortLabel: 'Equipe & DRE',
    category: 'Resultado Líquido',
    title: 'Comissionamento por cadista e DRE real descontando custos operacionais.',
    description:
      'Acompanhe o volume produzido por cada designer, o valor exato de comissão percentual e a margem líquida real do laboratório após descontar discos de zircônia, licenças e estrutura.',
    lightImage: '/screenshots/equipe-light.png',
    darkImage: '/screenshots/equipe-dark.png',
    highlights: [
      'Painel individual por cadista com produção, comissão e margem do laboratório',
      'Cadastro de despesas fixas e variáveis (Exocad, discos, fresagem, energia)',
      'Lucro líquido real e margem percentual recalculados continuamente',
      'Escala sem esforço do cadista autônomo para equipes multidisciplinares',
    ],
    specs: [
      { label: 'Cálculo', value: 'DRE automático' },
      { label: 'Equipe', value: 'Comissão %' },
      { label: 'Custos', value: '7 categorias' },
    ],
  },
  {
    id: 'agenda',
    label: 'Agenda & Prazos',
    shortLabel: 'Agenda',
    category: 'Prazos',
    title: 'Calendário integrado de entregas protéticas e datas de fechamento.',
    description:
      'Enxergue o mês inteiro com distinção visual entre prazos de entrega, vencimentos de cobrança e lançamentos do dia — evitando atrasos em casos estéticos e protocolos.',
    lightImage: '/screenshots/agenda-light.png',
    darkImage: '/screenshots/agenda-dark.png',
    highlights: [
      'Filtros visuais para prazos de entrega, datas de cobrança e trabalhos lançados',
      'Detalhamento diário lateral com valor total previsto e edição rápida',
      'Lançamento direto de novos trabalhos na data selecionada',
      'Acesso imediato à folha de fechamento a partir do vencimento',
    ],
    specs: [
      { label: 'Visão', value: 'Mensal + diária' },
      { label: 'Alertas', value: 'Atraso zero' },
      { label: 'Atalho', value: 'Folha PIX' },
    ],
  },
  {
    id: 'fluxo-ai',
    label: 'Fluxo AI',
    shortLabel: 'Fluxo AI',
    category: 'Produtividade',
    title: 'Dite pedidos por voz, cole prints do WhatsApp e consulte o caixa sem sair do Exocad.',
    description:
      'Acionado por comando de voz ou pelo atalho global Ctrl+Shift+Space no Windows, o Fluxo AI lê prints de pedidos, lança trabalhos no banco local, gera planilhas Excel e responde por voz.',
    lightImage: '/screenshots/fluxo-ai-light.png',
    darkImage: '/screenshots/fluxo-ai-dark.png',
    highlights: [
      'Reconhecimento de voz PT-BR local (Whisper CPU, sem consumir VRAM da placa de vídeo)',
      'Leitura de prints do WhatsApp e Exocad (Ctrl+V) para cadastrar casos e orçamentos',
      'Atuação direta no sistema: cria registros, edita etapas e exporta planilhas',
      'Opera 100% localmente via Ollama ou em modo híbrido com Gemini',
    ],
    specs: [
      { label: 'Voz local', value: '0 MB VRAM' },
      { label: 'Atalho', value: 'Ctrl+Shift+Esp' },
      { label: 'Memória', value: '3 camadas' },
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
    category: 'Estética Dental',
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
    category: 'Reabilitação',
  },
  {
    id: 'protocolo',
    name: 'Protocolo sobre Implantes',
    shortName: 'Protocolo Arcada',
    unitPrice: 145,
    material: 'Zircônia + Ti-Base',
    cadMinutesPerUnit: 18,
    category: 'Implantodontia',
  },
];

export interface FluxoAiScenario {
  id: string;
  tag: string;
  inputMode: 'Voz' | 'Print / OCR' | 'Consulta';
  command: string;
  steps: string[];
  reply: string;
  summary: Array<{ label: string; value: string }>;
}

export const FLUXO_AI_SCENARIOS: FluxoAiScenario[] = [
  {
    id: 'voice-create',
    tag: 'Lançamento por voz',
    inputMode: 'Voz',
    command:
      '“Fluxo AI, lança 6 lentes de contato E-max cor BL1 nos dentes 13 ao 23 da Dra. Beatriz Alencar para a paciente Mariana Costa, prioridade Express.”',
    steps: [
      'Tabela personalizada da Dra. Beatriz Alencar aplicada (R$ 135/elem.)',
      'Caso inserido em Recebido / STL com odontograma FDI 13–23',
      'Confirmação falada em voz neural PT-BR (0 MB VRAM)',
    ],
    reply:
      'Caso registrado com sucesso: 6 Lentes de Contato em Dissilicato E-max (cor BL1, dentes 13 a 23) para Mariana Costa — total de R$ 810,00 com prioridade Express.',
    summary: [
      { label: 'Paciente', value: 'Mariana Costa' },
      { label: 'Odontograma FDI', value: '13, 12, 11, 21, 22, 23' },
      { label: 'Material e Cor', value: 'Dissilicato E-max · BL1' },
      { label: 'Valor calculado', value: 'R$ 810,00' },
    ],
  },
  {
    id: 'whatsapp-ocr',
    tag: 'Leitura de print do WhatsApp',
    inputMode: 'Print / OCR',
    command:
      '[Ctrl+V com print da conversa da clínica] — “Fluxo AI, extrai os dados desse pedido e monta o orçamento para o Dr. Henrique.”',
    steps: [
      'Print lido localmente via visão computacional (1,1 s)',
      'Nota técnica recuperada: Ti-Base Medentika · espaço cimentante 0.05 mm',
      'Orçamento estruturado pronto para copiar e responder',
    ],
    reply:
      'Identifiquei um Protocolo Superior sobre Implantes (12 elementos, Zircônia Translúcida, cor A1) para o Implante Center Rio. O orçamento total ficou em R$ 2.670,00.',
    summary: [
      { label: 'Cliente', value: 'Dr. Henrique Bastos (Clínica)' },
      { label: 'Serviço extraído', value: 'Protocolo sobre Implantes (12 el.)' },
      { label: 'Parâmetro clínico', value: 'Ti-Base Medentika · 0.05 mm' },
      { label: 'Orçamento', value: 'R$ 2.670,00' },
    ],
  },
  {
    id: 'dre-pix',
    tag: 'DRE e fechamentos da semana',
    inputMode: 'Consulta',
    command:
      '“Quais fechamentos vencem nos próximos dias e qual é o meu lucro líquido real do mês?”',
    steps: [
      '3 clientes localizados com vencimento nas próximas 72h',
      'Comissões de 4 cadistas e despesas do mês consolidadas',
      'Planilha gerencial (.xlsx) disponibilizada para download',
    ],
    reply:
      'Faturamento do mês em R$ 15.270,00. Descontando R$ 4.772,50 de comissões e R$ 2.960,00 de despesas, o lucro líquido real é de R$ 7.537,50 (margem de 49,4%). Há R$ 6.840,00 em folhas prontas para envio.',
    summary: [
      { label: 'Faturamento mensal', value: 'R$ 15.270,00' },
      { label: 'Comissões + custos', value: '- R$ 7.732,50' },
      { label: 'Lucro líquido real', value: 'R$ 7.537,50 (49,4%)' },
      { label: 'Fechamentos (72h)', value: '3 folhas · R$ 6.840,00' },
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: 'O que significa o Fluxo CAD estar em fase Beta aberta?',
    a: 'Significa que o sistema principal (leitor Exocad .dentalProject, Kanban 5 etapas, Odontograma FDI, fechamento com QR Code PIX, DRE, SQLite local, rede LAN e Fluxo AI) já está funcional e em testes práticos com laboratórios e cadistas pioneiros. Quem entra nesta fase recebe acompanhamento direto da VEXX Web, atualizações frequentes via Central OTA, influencia prioridades do roadmap e garante condições especiais de pioneiro.',
  },
  {
    q: 'Como funciona a integração automática com o Exocad?',
    a: 'Você indica a pasta de trabalho do Exocad nas configurações do Fluxo CAD. Sempre que um arquivo .dentalProject (XML) é criado ou atualizado, o sistema lê paciente, dentista/clínica, dentes ativos no odontograma FDI, escala VITA e material, sugerindo o cadastro pronto para o Kanban.',
  },
  {
    q: 'O sistema depende de internet para funcionar no dia a dia?',
    a: 'Não. O Fluxo CAD roda como aplicativo desktop nativo no Windows com banco SQLite local e backups automáticos. Mesmo se a internet do laboratório oscilar, sua produção, cadastro de trabalhos e consultas seguem operando normalmente com total privacidade dos dados clínicos (LGPD).',
  },
  {
    q: 'Consigo usar em mais de um computador, tablet ou celular na bancada?',
    a: 'Sim. O aplicativo inclui um servidor de rede local (LAN). Qualquer estação, notebook, tablet ou celular conectado ao mesmo Wi-Fi acessa o sistema pelo navegador em tempo real, com proteção opcional por PIN de rede.',
  },
  {
    q: 'O Fluxo AI consome a placa de vídeo usada pelo Exocad?',
    a: 'O reconhecimento de voz (Whisper PT-BR) e a síntese de voz neural operam com 0 MB de VRAM. Para inteligência de texto e leitura de prints, você pode alternar entre modelos locais otimizados (Ollama) ou modo híbrido na nuvem (Gemini) conforme a configuração da sua máquina.',
  },
  {
    q: 'O QR Code PIX gerado na folha de fechamento é aceito em todos os bancos?',
    a: 'Sim. O sistema gera o código BR Code oficial (padrão EMVCo / Banco Central) vinculado à sua chave PIX e ao valor exato da folha de fechamento. O dentista pode pagar apontando a câmera ou usando o Copia e Cola enviado pelo WhatsApp.',
  },
  {
    q: 'O Fluxo CAD atende tanto cadistas autônomos quanto laboratórios maiores?',
    a: 'Sim. Para cadistas solo, oferece organização de clientes, tabelas individuais, cronômetro por trabalho e fechamento PIX rápido. Para laboratórios com equipe, libera comissões por cadista, DRE líquido, múltiplas contas White-Label e acesso simultâneo na rede local.',
  },
  {
    q: 'Posso colocar o logotipo e as cores do meu próprio laboratório?',
    a: 'Sim. A aba Marca & Preços permite configurar logomarca, CNPJ, dados de PIX, dez paletas executivas ou qualquer cor HEX personalizada, além de cinco superfícies visuais (Dia Clássico, Papel Quente, Noite Grafite, Azul Profundo e OLED).',
  },
  {
    q: 'Como funcionam as atualizações e o suporte após a contratação?',
    a: 'O sistema conta com atualização integrada via Central OTA — novas melhorias são aplicadas mantendo seu banco de dados intacto. A implantação assistida e o suporte técnico são realizados diretamente pela equipe da VEXX Web pelo WhatsApp +55 21 98020-2308.',
  },
];
