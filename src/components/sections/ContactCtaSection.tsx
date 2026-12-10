import { useState, type FormEvent } from 'react';
import { ArrowRight, Check, Instagram, Phone, Send } from 'lucide-react';
import { buildWhatsappUrl, CONTACT } from '@/data/fluxoData';

export function ContactCtaSection() {
  const [name, setName] = useState('');
  const [studio, setStudio] = useState('');
  const [profile, setProfile] = useState('Laboratório / Estúdio Digital');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const lines = [
      'Olá, equipe VEXX Web! Vim pelo site do *Fluxo CAD* e gostaria de agendar uma demonstração.',
      name.trim() ? `• *Nome:* ${name.trim()}` : null,
      studio.trim() ? `• *Laboratório/Estúdio:* ${studio.trim()}` : null,
      `• *Perfil:* ${profile}`,
      notes.trim() ? `• *Objetivo:* ${notes.trim()}` : null,
    ].filter(Boolean);

    window.open(buildWhatsappUrl(lines.join('\n')), '_blank', 'noopener,noreferrer');
  };

  return (
    <section id="contato" className="py-24 sm:py-28 bg-white border-t border-[#E6E4DC]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Direct Channels */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-7">
            <div className="space-y-3.5">
              <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#0D5C63] font-medium">
                Beta Aberta · Laboratórios Pioneiros
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#102027] leading-tight">
                Participe dos testes oficiais com a equipe{' '}
                <span className="font-serif-accent italic font-normal text-[#0D5C63]">
                  {CONTACT.companyName}
                </span>
                .
              </h2>
              <p className="text-[#52626B] text-base leading-relaxed">
                O Fluxo CAD está em <strong>fase Beta aberta</strong>: fazemos uma demonstração ao
                vivo, implantamos na bancada do seu laboratório e acompanhamos o uso de perto para
                evoluir o sistema com atualizações OTA contínuas.
              </p>
            </div>

            <div className="space-y-3">
              <a
                href={buildWhatsappUrl(
                  'Olá! Gostaria de falar sobre a contratação do Fluxo CAD para o meu laboratório.'
                )}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 p-5 rounded-2xl bg-[#FAF9F6] border border-[#E4E2DA] hover:border-[#0D5C63] transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#0D5C63] text-white flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase text-[#637680]">
                      Telefone e WhatsApp Comercial
                    </div>
                    <div className="text-lg font-bold font-mono-tech text-[#102027] mt-0.5">
                      {CONTACT.phoneDisplay}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#0D5C63] group-hover:translate-x-1 transition" />
              </a>

              <a
                href={CONTACT.instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between gap-4 p-5 rounded-2xl bg-[#FAF9F6] border border-[#E4E2DA] hover:border-[#B08952] transition group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-[#F3ECE0] text-[#8A6838] border border-[#E5D7BC] flex items-center justify-center flex-shrink-0">
                    <Instagram className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-mono-tech text-[11px] uppercase text-[#637680]">
                      Instagram Oficial
                    </div>
                    <div className="text-lg font-bold text-[#102027] mt-0.5">
                      {CONTACT.instagramHandle}
                    </div>
                    <div className="text-xs text-[#6B7C85]">instagram.com/vexx_web</div>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 text-[#8A6838] group-hover:translate-x-1 transition" />
              </a>
            </div>

            <div className="pt-5 border-t border-[#ECEAE3] grid grid-cols-2 gap-2.5 text-xs text-[#3F535C]">
              {[
                'Configuração Exocad Watcher',
                'Ajuste da rede Wi-Fi LAN',
                'Setup de voz Fluxo AI',
                'Importação da tabela de preços',
              ].map((txt) => (
                <span key={txt} className="flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-[#0D5C63] flex-shrink-0" />
                  {txt}
                </span>
              ))}
            </div>
          </div>

          {/* Right Clean Briefing Form */}
          <div className="lg:col-span-7 bg-[#FAF9F6] rounded-3xl border border-[#E4E2DA] p-6 sm:p-9 shadow-clinical">
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-[#102027]">
                Inscrever laboratório na Beta Aberta
              </h3>
              <p className="text-sm text-[#52626B] mt-1">
                Informe os dados básicos abaixo para iniciar o atendimento direto no nosso WhatsApp
                e garantir sua vaga no grupo de laboratórios pioneiros.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#31424B] mb-1.5">
                    Seu nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex.: Dr. Rafael / Tiago Silva"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#DCDAD1] focus:border-[#0D5C63] focus:outline-none text-sm text-[#102027] placeholder:text-[#98A4AA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#31424B] mb-1.5">
                    Laboratório ou estúdio
                  </label>
                  <input
                    type="text"
                    value={studio}
                    onChange={(e) => setStudio(e.target.value)}
                    placeholder="Ex.: Precision Digital Lab"
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#DCDAD1] focus:border-[#0D5C63] focus:outline-none text-sm text-[#102027] placeholder:text-[#98A4AA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1.5">
                  Perfil da operação
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    'Cadista Solo (Home Office)',
                    'Laboratório / Estúdio Digital',
                    'Grande Lab + 5 Eixos',
                  ].map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setProfile(opt)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-center transition cursor-pointer ${
                        profile === opt
                          ? 'bg-[#0D5C63] border-[#0D5C63] text-white'
                          : 'bg-white border-[#DCDAD1] text-[#52626B] hover:border-[#0D5C63]/50 hover:text-[#102027]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#31424B] mb-1.5">
                  Principal necessidade hoje (opcional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex.: Automatizar folha de fechamento PIX, controlar comissões de 4 cadistas e integrar com Exocad..."
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#DCDAD1] focus:border-[#0D5C63] focus:outline-none text-sm text-[#102027] placeholder:text-[#98A4AA] resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl bg-[#0D5C63] hover:bg-[#094146] text-white font-semibold text-sm sm:text-base transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Iniciar atendimento no WhatsApp ({CONTACT.phoneDisplay})
              </button>

              <p className="text-center text-xs text-[#6B7C85]">
                Atendimento direto em horário comercial pelo WhatsApp ou Direct no Instagram{' '}
                <a
                  href={CONTACT.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#0D5C63] font-medium hover:underline"
                >
                  {CONTACT.instagramHandle}
                </a>
                .
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
