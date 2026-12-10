import { useState } from 'react';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { buildWhatsappUrl, CONTACT, FAQ_ITEMS } from '@/data/fluxoData';

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-24 sm:py-28 bg-[#F7F6F2] border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Sticky Editorial Intro */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-4">
            <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
              Dúvidas Técnicas
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027] leading-tight">
              Perguntas frequentes sobre implantação e uso.
            </h2>
            <p className="text-sm text-[#52626B] leading-relaxed">
              Não encontrou sua dúvida sobre integração com Exocad, rede LAN ou licenciamento? Fale
              diretamente com nossa equipe técnica.
            </p>
            <a
              href={buildWhatsappUrl('Olá! Tenho uma dúvida técnica sobre o Fluxo CAD.')}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D5C63] hover:text-[#094146] pt-1"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp: {CONTACT.phoneDisplay}
            </a>
          </div>

          {/* Right Clean Hairline Accordion */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-[#E4E2DA] divide-y divide-[#ECEAE3] px-6 sm:px-8">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 py-5 text-left cursor-pointer group"
                  >
                    <span className="text-sm sm:text-base font-semibold text-[#102027] group-hover:text-[#0D5C63] transition">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#6B7C85] flex-shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#0D5C63]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-5 pr-6 text-sm text-[#52626B] leading-relaxed">{item.a}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
