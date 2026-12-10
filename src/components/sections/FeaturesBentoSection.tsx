import { Check } from 'lucide-react';
import { FEATURE_IMAGES } from '@/data/fluxoData';

const TECHNICAL_CAPABILITIES = [
  {
    num: '03',
    title: 'White-Label e 5 superfícies visuais',
    desc: 'Personalize com logotipo do laboratório, CNPJ, chave PIX, dez paletas executivas ou qualquer cor HEX — incluindo Dia Clássico, Papel Quente e Azul Profundo CAD.',
  },
  {
    num: '04',
    title: 'Rede local (Wi-Fi LAN) com PIN',
    desc: 'Roda nativamente no Windows 24/7 na bandeja e libera acesso simultâneo pelo navegador em outros computadores, tablets ou celulares da mesma rede.',
  },
  {
    num: '05',
    title: 'Radar de oscilação e retenção',
    desc: 'Compare o volume dos últimos 7 e 30 dias por dentista, clínica, laboratório ou cadista, identificando rapidamente quem reduziu envios ou gerou retrabalho.',
  },
  {
    num: '06',
    title: 'Tabelas individuais e reajuste em lote',
    desc: 'Configure valores específicos por cliente sem perder a tabela base do estúdio. Precisa reajustar preços? Atualize em lote com pré-visualização imediata.',
  },
  {
    num: '07',
    title: 'Central OTA e backups automáticos',
    desc: 'Atualizações aplicadas diretamente no aplicativo sem afetar seu banco SQLite. Inclui backups automáticos, exportação JSON e importador inteligente de CSV.',
  },
  {
    num: '08',
    title: 'Produtividade real de bancada',
    desc: 'Busca global instantânea (/), calculadora flutuante de orçamentos (Alt+C), atalhos Alt+1 a Alt+9, Modo Privacidade e desfazer em um clique.',
  },
];

export function FeaturesBentoSection() {
  return (
    <section id="funcionalidades" className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
        {/* Section Intro */}
        <div className="max-w-3xl space-y-3">
          <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
            Arquitetura Operacional
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-[#102027] leading-[1.12]">
            Construído em torno da rotina real de{' '}
            <span className="font-serif-accent italic font-normal text-[#0D5C63]">
              estúdios digitais e laboratórios
            </span>
            .
          </h2>
          <p className="text-[#52626B] text-base sm:text-lg leading-relaxed">
            Em vez de adaptar planilhas genéricas para a prótese dentária, cada módulo do Fluxo CAD
            foi feito para a rotina do cadista, do estúdio digital e do fechamento com clientes.
          </p>
        </div>

        {/* Editorial Chapter 01: Exocad + Kanban */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="font-mono-tech text-xs text-[#B08952] font-semibold tracking-wider">
              01 / INTEGRAÇÃO EXOCAD & KANBAN
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#102027] leading-tight">
              Detecta arquivos <span className="font-mono-tech text-xl text-[#0D5C63]">.dentalProject</span> e
              mede o ganho por hora desenhada.
            </h3>
            <p className="text-sm sm:text-base text-[#52626B] leading-relaxed">
              Aponte a pasta de projetos do Exocad nas configurações do aplicativo. Ao salvar um
              arquivo <span className="font-mono-tech text-[#102027]">.dentalProject</span> (XML), o
              monitor lê paciente, dentista/clínica, dentes ativos no odontograma FDI, escala VITA e
              material, deixando o caso pronto para entrar no quadro Kanban de cinco etapas.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-[#31424B]">
              {[
                'Reconhecimento automático de Zircônia, Dissilicato E-max, PMMA, Titânio e Resina 3D',
                'Cronômetro nativo no cartão que exibe seu retorno real em R$/hora',
                'Controle de retrabalho com causa raiz (clínica, desenho CAD ou fresagem)',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden border border-[#E2E0D8] bg-[#FAF9F6] p-2.5 shadow-clinical">
              <img
                src={FEATURE_IMAGES.kanbanLight}
                alt="Quadro Kanban de 5 etapas do Fluxo CAD com cronômetro e odontograma"
                className="w-full aspect-[16/10] object-cover object-top rounded-xl border border-[#ECEAE3] block"
                decoding="async"
              />
            </div>
          </div>
        </div>

        {/* Editorial Chapter 02: Fechamento PIX + DRE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-2xl overflow-hidden border border-[#E2E0D8] bg-[#FAF9F6] p-2.5 shadow-clinical">
              <img
                src={FEATURE_IMAGES.fechamentoLight}
                alt="Folha de fechamento do Fluxo CAD com QR Code PIX gerado automaticamente"
                className="w-full aspect-[16/10] object-cover object-top rounded-xl border border-[#ECEAE3] block"
                decoding="async"
              />
            </div>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="font-mono-tech text-xs text-[#B08952] font-semibold tracking-wider">
              02 / FECHAMENTO FINANCEIRO & PIX NATIVO
            </div>
            <h3 className="text-2xl sm:text-3xl font-bold text-[#102027] leading-tight">
              Feche semanas e quinzenas em segundos — com QR Code PIX pronto para pagamento.
            </h3>
            <p className="text-sm sm:text-base text-[#52626B] leading-relaxed">
              Cada dentista, clínica ou laboratório tem seu ciclo de cobrança e sua própria tabela
              de preços. Quando chega o vencimento, o sistema alerta na tela inicial e monta o
              extrato completo com sua marca, QR Code PIX e atalhos para abrir a mensagem pronta no
              WhatsApp, Gmail ou e-mail.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-[#31424B]">
              {[
                'QR Code PIX BR Code padrão Banco Central no valor exato da folha',
                'Abre mensagem formatada no WhatsApp, Gmail ou app de e-mail + impressão em PDF',
                'Integração com comissões de cadistas, despesas cadastradas e lucro líquido do mês',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#0D5C63] flex-shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Architectural Hairline Technical Spec Grid (03 - 08) */}
        <div className="border-t border-[#E6E4DC] pt-14">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {TECHNICAL_CAPABILITIES.map((cap) => (
              <div key={cap.num} className="space-y-2.5">
                <div className="font-mono-tech text-xs text-[#B08952] font-semibold">{cap.num}</div>
                <h4 className="text-lg font-bold text-[#102027]">{cap.title}</h4>
                <p className="text-sm text-[#52626B] leading-relaxed">{cap.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
