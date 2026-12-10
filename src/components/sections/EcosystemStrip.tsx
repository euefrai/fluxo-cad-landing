const ECOSYSTEM_ITEMS = [
  { label: 'Leitor Exocad XML', detail: 'Arquivos .dentalProject locais' },
  { label: 'Banco SQLite Local', detail: 'Até 25 backups automáticos' },
  { label: 'Rede Wi-Fi (LAN)', detail: 'Acesso pelo navegador + PIN' },
  { label: 'PIX BR Code', detail: 'QR Code padrão Banco Central' },
  { label: 'Fluxo AI & Voz', detail: 'Fluxo, Luna e Marcos · 0 MB VRAM' },
  { label: 'Windows Nativo', detail: 'Bandeja 24/7 + atalhos globais' },
];

export function EcosystemStrip() {
  return (
    <section className="bg-[#FAF9F6] border-y border-[#E6E4DC] py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-y-5 gap-x-6">
          {ECOSYSTEM_ITEMS.map((item, idx) => (
            <div
              key={item.label}
              className={`${idx > 0 ? 'lg:border-l lg:border-[#E4E2DA] lg:pl-6' : ''}`}
            >
              <div className="text-xs font-semibold text-[#102027]">{item.label}</div>
              <div className="text-[11px] text-[#637680] mt-0.5">{item.detail}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
