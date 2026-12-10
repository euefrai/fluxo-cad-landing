import agendaDarkImg from '@/assets/screenshots/agenda-dark.webp';
import agendaLightImg from '@/assets/screenshots/agenda-light.webp';
import analyticsDarkImg from '@/assets/screenshots/analytics-dark.webp';
import analyticsLightImg from '@/assets/screenshots/analytics-light.webp';
import dashboardDarkImg from '@/assets/screenshots/dashboard-dark.webp';
import dashboardLightImg from '@/assets/screenshots/dashboard-light.webp';
import equipeDarkImg from '@/assets/screenshots/equipe-dark.webp';
import equipeLightImg from '@/assets/screenshots/equipe-light.webp';
import fechamentoDarkImg from '@/assets/screenshots/fechamento-dark.webp';
import fechamentoLightImg from '@/assets/screenshots/fechamento-light.webp';
import fluxoAiDarkImg from '@/assets/screenshots/fluxo-ai-dark.webp';
import fluxoAiLightImg from '@/assets/screenshots/fluxo-ai-light.webp';
import kanbanDarkImg from '@/assets/screenshots/kanban-dark.webp';
import kanbanLightImg from '@/assets/screenshots/kanban-light.webp';
import odontogramaDarkImg from '@/assets/screenshots/odontograma-dark.webp';
import odontogramaLightImg from '@/assets/screenshots/odontograma-light.webp';

export const FEATURE_IMAGES = {
  kanbanLight: kanbanLightImg,
  fechamentoLight: fechamentoLightImg,
};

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
    title: 'Bancada do dia, lembretes de cobrança e caixa líquido em uma única tela.',
    description:
      'A tela inicial reúne urgências da produção, lembretes de fechamento por cliente e indicadores de hoje, 7 dias, mês e ano já considerando despesas e comissões cadastradas.',
    lightImage: dashboardLightImg,
    darkImage: dashboardDarkImg,
    highlights: [
      'Alertas de fechamento por ciclo (semanal, quinzenal ou mensal) com atalho para WhatsApp e e-mail',
      'Bancada de Hoje separando atrasados, entregas do dia, Express e cronômetros ativos',
      'Resumo diário formatado para copiar ou abrir direto no WhatsApp',
      'Layout de blocos reorganizável e Modo Privacidade para ocultar valores em R$',
    ],
    specs: [
      { label: 'Banco local', value: 'SQLite' },
      { label: 'Sincronia LAN', value: 'Via SSE' },
      { label: 'Superfícies', value: '5 temas' },
    ],
  },
  {
    id: 'kanban',
    label: 'Fluxo CAD Kanban',
    shortLabel: 'Kanban CAD',
    category: 'Produção',
    title: 'Acompanhe cada trabalho do recebimento até a entrega final.',
    description:
      'Quadro dividido em cinco etapas operacionais. Cada cartão mostra cliente, dentes FDI, escala VITA, material, prioridade e um cronômetro integrado que calcula o valor por hora trabalhada.',
    lightImage: kanbanLightImg,
    darkImage: kanbanDarkImg,
    highlights: [
      'Cinco colunas: Recebido / STL, Desenhando Exocad, Aprovação, Fresagem / 3D e Finalizado',
      'Cronômetro por cartão com cálculo automático de retorno em R$/hora',
      'Classificação visual por Doutor, Clínica, Laboratório ou Outro',
      'Registro de repetições com motivo e causa raiz (clínica, desenho CAD, fresagem ou outro)',
    ],
    specs: [
      { label: 'Fluxo', value: '5 etapas' },
      { label: 'Métrica', value: 'R$ / hora' },
      { label: 'Leitor XML', value: '.dentalProject' },
    ],
  },
  {
    id: 'fechamento',
    label: 'Fechamento & QR Code PIX',
    shortLabel: 'Fechamento PIX',
    category: 'Financeiro',
    title: 'Folha de fechamento pronta com QR Code PIX e atalhos de envio.',
    description:
      'Filtre por cliente e período, aplique descontos ou acréscimos e gere um extrato com os dados da sua marca, QR Code PIX padrão Banco Central e botões para abrir a cobrança pronta no WhatsApp, Gmail, e-mail ou impressão/PDF.',
    lightImage: fechamentoLightImg,
    darkImage: fechamentoDarkImg,
    highlights: [
      'QR Code PIX BR Code gerado automaticamente com sua chave e valor exato da folha',
      'Abre mensagem pronta no WhatsApp, Gmail ou app de e-mail em 1 clique + botão Copiar PIX',
      'Impressão limpa / salvar em PDF pelo navegador com a marca configurada no app',
      'Baixa em lote dos trabalhos pendentes salvando o histórico de fechamentos no SQLite',
    ],
    specs: [
      { label: 'Padrão PIX', value: 'BR Code' },
      { label: 'Ações', value: 'WhatsApp / PDF' },
      { label: 'Identidade', value: 'White-Label' },
    ],
  },
  {
    id: 'odontograma',
    label: 'Odontograma FDI & Cadastro',
    shortLabel: 'Odontograma FDI',
    category: 'Cadastro Técnico',
    title: 'Registro detalhado com Odontograma FDI 2D, escala VITA e tabela personalizada.',
    description:
      'Selecione dentes individuais ou arcadas completas no odontograma de 32 dentes, defina cor na escala VITA, material CAD, vínculo com a pasta do projeto Exocad e preço unitário.',
    lightImage: odontogramaLightImg,
    darkImage: odontogramaDarkImg,
    highlights: [
      'Odontograma FDI completo (11–48) com botões rápidos para Arcada Superior e Inferior',
      'Escala VITA (A1 a BL4) e materiais CAD/CAM pré-cadastrados ou texto livre',
      'Opção para atualizar automaticamente o valor na tabela personalizada do cliente',
      'Marcação dedicada para cortesia e repetição/retrabalho com registro do motivo',
    ],
    specs: [
      { label: 'Notação', value: 'FDI 32 dentes' },
      { label: 'Cores', value: '18 tons VITA' },
      { label: 'Materiais', value: '9+ opções' },
    ],
  },
  {
    id: 'analytics',
    label: 'Indicadores & Meta Mensal',
    shortLabel: 'Indicadores',
    category: 'Análise Financeira',
    title: 'Evolução de faturamento, meta mensal e radar de clientes.',
    description:
      'Visualize o valor pago versus a receber ao longo do tempo, acompanhe o progresso da meta mensal do estúdio e compare a oscilação de volume por dentista, clínica ou cadista.',
    lightImage: analyticsLightImg,
    darkImage: analyticsDarkImg,
    highlights: [
      'Gráfico empilhado Pago × A Receber por faturamento, casos ou elementos (diário, semanal ou mensal)',
      'Anel de meta mensal com projeção de fechamento e ritmo diário necessário',
      'Indicador de retorno CAD (R$/h) baseado nos tempos registrados no cronômetro',
      'Radar de performance (7d e 30d) destacando variação de volume e taxa de repetição',
    ],
    specs: [
      { label: 'Visões', value: 'Dia / Sem / Mês' },
      { label: 'Projeção', value: 'Ritmo diário' },
      { label: 'Radar', value: '7d e 30d' },
    ],
  },
  {
    id: 'equipe',
    label: 'Equipe, Comissões & DRE',
    shortLabel: 'Equipe & DRE',
    category: 'Resultado Líquido',
    title: 'Comissionamento por cadista e cálculo de lucro líquido com despesas.',
    description:
      'Cadastre os cadistas com percentual de comissão, registre despesas fixas ou pontuais em sete categorias e acompanhe o faturamento, comissões, custos e lucro líquido real do mês.',
    lightImage: equipeLightImg,
    darkImage: equipeDarkImg,
    highlights: [
      'Resumo por cadista mostrando valor produzido, comissão devida e margem do laboratório',
      'Cadastro de despesas (licenças, fresagem/terceiros, infra, equipamentos, impostos, marketing, operacional)',
      'Cálculo contínuo do lucro líquido e da margem percentual do mês',
      'Funciona tanto para cadista individual quanto para equipes com vários designers',
    ],
    specs: [
      { label: 'Resultado', value: 'Lucro real' },
      { label: 'Equipe', value: 'Comissão %' },
      { label: 'Despesas', value: '7 categorias' },
    ],
  },
  {
    id: 'agenda',
    label: 'Agenda & Prazos',
    shortLabel: 'Agenda',
    category: 'Prazos',
    title: 'Calendário mensal reunindo entregas, datas de cobrança e lançamentos.',
    description:
      'Visualize no mesmo calendário os prazos de entrega dos trabalhos, os dias de fechamento dos clientes e os casos lançados em cada data, com resumo detalhado no painel lateral.',
    lightImage: agendaLightImg,
    darkImage: agendaDarkImg,
    highlights: [
      'Filtros visuais separando prazos de entrega, vencimentos de cobrança e lançamentos',
      'Painel lateral com as entregas do dia, clientes a cobrar e atalho de edição',
      'Criação rápida de novo trabalho já vinculado à data selecionada',
      'Acesso direto à folha de fechamento a partir do vencimento',
    ],
    specs: [
      { label: 'Visão', value: 'Mensal + diária' },
      { label: 'Filtros', value: '3 camadas' },
      { label: 'Atalho', value: 'Folha PIX' },
    ],
  },
  {
    id: 'fluxo-ai',
    label: 'Fluxo AI',
    shortLabel: 'Fluxo AI',
    category: 'Assistente Integrado',
    title: 'Três perfis de IA (Fluxo, Luna e Marcos) com voz, prints e ações no sistema.',
    description:
      'Acionado dentro do app (Ctrl+K) ou de qualquer janela do Windows (Ctrl+Shift+Space / Alt+J), o Fluxo AI executa comandos no banco local, lê prints colados com Ctrl+V, localiza arquivos no PC e gera planilhas Excel (.xls) e CSV.',
    lightImage: fluxoAiLightImg,
    darkImage: fluxoAiDarkImg,
    highlights: [
      'Três perfis selecionáveis (Fluxo, Luna e Marcos) com memória em 3 camadas e habilidades personalizáveis',
      'Reconhecimento de voz local (Whisper-Base PT-BR na CPU, 0 MB VRAM) e vozes neurais PT-BR ou Kokoro offline',
      'Leitura de prints colados (Ctrl+V), captura de tela no app desktop e busca de arquivos STL no computador',
      'Roda localmente com Ollama (requer Ollama instalado) ou em modo híbrido com sua própria chave de API (ex.: Gemini)',
    ],
    specs: [
      { label: 'Perfis IA', value: 'Fluxo / Luna / Marcos' },
      { label: 'Atalho', value: 'Ctrl+Shift+Esp' },
      { label: 'Exportação', value: 'Excel .xls / CSV' },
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
    name: 'Ponte Fixa (por elemento)',
    shortName: 'Ponte Fixa',
    unitPrice: 98,
    material: 'Zircônia Multicamada',
    cadMinutesPerUnit: 16,
    category: 'Prótese Fixa',
  },
  {
    id: 'protocolo',
    name: 'Protocolo sobre Implantes',
    shortName: 'Protocolo Arcada',
    unitPrice: 145,
    material: 'Zircônia + Ti-Base',
    cadMinutesPerUnit: 18,
    category: 'Implantes',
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
      'Consulta a tabela personalizada da cliente no SQLite local',
      'Cria o trabalho em Recebido / STL com odontograma FDI 13–23',
      'Retorna confirmação em texto e áudio neural PT-BR (0 MB VRAM)',
    ],
    reply:
      'Caso registrado: 6 Lentes de Contato em Dissilicato E-max (cor BL1, dentes 13 a 23) para Mariana Costa, vinculado à Dra. Beatriz Alencar, com prioridade Express.',
    summary: [
      { label: 'Paciente', value: 'Mariana Costa' },
      { label: 'Odontograma FDI', value: '13, 12, 11, 21, 22, 23' },
      { label: 'Material e Cor', value: 'Dissilicato E-max · BL1' },
      { label: 'Valor calculado', value: 'R$ 810,00' },
    ],
  },
  {
    id: 'whatsapp-ocr',
    tag: 'Leitura de print (Ctrl+V)',
    inputMode: 'Print / OCR',
    command:
      '[Ctrl+V com print da conversa do pedido] — “Fluxo AI, extrai os dados desse print e monta um orçamento para o Dr. Henrique.”',
    steps: [
      'Analisa a imagem colada usando modelo multimodal configurado (Ollama local ou API)',
      'Cruza o serviço identificado com a tabela de preços e notas técnicas do cliente',
      'Exibe o card de orçamento estruturado pronto para copiar',
    ],
    reply:
      'Extraí do print um Protocolo sobre Implantes (12 elementos, Zircônia Translúcida, cor A1) para o Dr. Henrique Bastos e montei o orçamento com os valores da tabela cadastrada.',
    summary: [
      { label: 'Cliente', value: 'Dr. Henrique Bastos (Clínica)' },
      { label: 'Serviço identificado', value: 'Protocolo sobre Implantes (12 el.)' },
      { label: 'Nota técnica salva', value: 'Ti-Base · Espaço 0.05 mm' },
      { label: 'Orçamento gerado', value: 'Pronto para copiar' },
    ],
  },
  {
    id: 'dre-pix',
    tag: 'Financeiro & Planilha Excel',
    inputMode: 'Consulta',
    command:
      '“Quais fechamentos vencem nos próximos dias, qual o lucro líquido do mês e gera uma planilha completa?”',
    steps: [
      'Consulta vencimentos cadastrados nos ciclos dos clientes',
      'Consolida faturamento, comissões da equipe e despesas do mês no SQLite',
      'Gera planilha multi-abas em Excel (.xls) e CSV para download imediato',
    ],
    reply:
      'Resumo financeiro atualizado no card abaixo com faturamento pago, valores a receber, comissões, despesas, lucro líquido real e link direto para baixar a planilha em Excel (.xls) ou CSV.',
    summary: [
      { label: 'Módulo consultado', value: 'Resumo Financeiro + DRE' },
      { label: 'Alertas', value: 'Fechamentos próximos listados' },
      { label: 'Exportação', value: 'Excel (.xls) multi-abas e CSV' },
      { label: 'Fonte dos dados', value: 'Banco SQLite local' },
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: 'O que significa o Fluxo CAD estar em fase Beta aberta?',
    a: 'Significa que o aplicativo já está funcional em seus módulos principais (leitor Exocad .dentalProject, Kanban 5 etapas, Odontograma FDI, fechamento com QR Code PIX, equipe/DRE, banco SQLite local, rede LAN e Fluxo AI), mas segue em evolução ativa. Cadistas e laboratórios pioneiros podem testar, usar na rotina e enviar sugestões diretamente para a VEXX Web, recebendo melhorias via Central OTA.',
  },
  {
    q: 'O Fluxo CAD substitui o Exocad ou abre modelos 3D STL para edição?',
    a: 'Não. O Fluxo CAD é uma plataforma de gestão, produção e controle financeiro — o desenho 3D continua acontecendo no seu Exocad. O sistema integra-se monitorando sua pasta de arquivos .dentalProject (XML), vinculando o caminho da pasta STL ao trabalho e localizando arquivos STL no computador pelo Fluxo AI. Os modelos 3D desta página são demonstrações interativas ilustrativas.',
  },
  {
    q: 'Como funciona o envio da folha de fechamento pelo WhatsApp e e-mail?',
    a: 'Na aba Fechamento / Folha, o Fluxo CAD monta automaticamente o extrato detalhado do cliente e gera o QR Code PIX (padrão BR Code do Banco Central). Ao clicar em Enviar WhatsApp, Gmail ou E-mail, o sistema abre o aplicativo ou página já com o texto completo e o PIX Copia e Cola preenchidos para você conferir e enviar — sem precisar configurar API paga do WhatsApp.',
  },
  {
    q: 'O sistema depende de internet para funcionar no dia a dia?',
    a: 'Não para o uso principal. O Fluxo CAD roda localmente no Windows salvando tudo em um arquivo SQLite no seu computador (com até 25 backups automáticos). Recursos que dependem de internet — como abrir o WhatsApp Web, usar vozes neurais online ou conectar uma API externa no Fluxo AI — exigem conexão; já o banco, Kanban, fechamento, Whisper local e Ollama funcionam offline.',
  },
  {
    q: 'Consigo usar em mais de um computador, tablet ou celular no laboratório?',
    a: 'Sim. O aplicativo inclui um servidor local na porta 8080 que libera acesso via navegador para outros PCs, tablets e celulares conectados à mesma rede Wi-Fi (LAN), com sincronização em tempo real e proteção opcional por PIN.',
  },
  {
    q: 'O Fluxo AI exige placa de vídeo potente ou chave de API paga?',
    a: 'O reconhecimento de voz (Whisper-Base PT-BR) e a síntese de voz (Neural PT-BR HD ou Kokoro-82M offline) rodam com 0 MB de VRAM na CPU. Para o chat inteligente e leitura de prints, você escolhe: rodar modelos locais via Ollama (se tiver hardware compatível instalado) ou conectar sua própria chave de API (como o Google AI Studio / Gemini).',
  },
  {
    q: 'O Fluxo CAD integra diretamente com fresadoras 5 eixos (Roland, VHF, etc.)?',
    a: 'Não há integração direta via cabo ou protocolo CAM com máquinas fresadoras. O sistema acompanha a etapa "Fresagem / 3D" no quadro Kanban, permite registrar notas técnicas do equipamento preferido na ficha do cliente, rastreia repetições com causa raiz e lança custos de fresagem no DRE.',
  },
  {
    q: 'Como funciona o licenciamento e o suporte durante a Fase Beta Aberta?',
    a: 'Você escolhe entre assinatura Mensal (30 dias), ciclo Anual (365 dias) ou Licença Vitalícia (pagamento único via PIX sem mensalidades), sempre com código exclusivo FCAD-XXXX vinculado à sua estação. Para agendar demonstração, testar na fase Beta ou tirar dúvidas técnicas, o atendimento é direto com a VEXX Web pelo WhatsApp +55 21 98020-2308.',
  },
];
