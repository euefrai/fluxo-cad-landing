import { MessageCircle } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function FloatingWhatsapp() {
  return (
    <a
      href={buildWhatsappUrl('Olá! Vim pela landing page do Fluxo CAD e quero tirar uma dúvida.')}
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 pl-4 pr-3.5 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-2xl shadow-emerald-500/35 transition-transform hover:scale-105"
      aria-label={`Falar no WhatsApp ${CONTACT.phoneDisplay}`}
    >
      <span className="hidden sm:inline">Falar no WhatsApp</span>
      <span className="relative flex items-center justify-center">
        <span className="absolute inline-flex h-full w-full rounded-full bg-white/40 animate-ping opacity-60" />
        <MessageCircle className="w-5 h-5 relative" />
      </span>
    </a>
  );
}
