import { MessageCircle } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function FloatingWhatsapp() {
  return (
    <a
      href={buildWhatsappUrl('Olá! Vim pelo site do Fluxo CAD e gostaria de tirar uma dúvida.')}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-xs sm:text-sm shadow-clinical-lg border border-white/15 transition"
      aria-label={`Conversar no WhatsApp ${CONTACT.phoneDisplay}`}
    >
      <MessageCircle className="w-4 h-4" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
