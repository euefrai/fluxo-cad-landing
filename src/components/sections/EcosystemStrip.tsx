const ECOSYSTEM_ITEMS = [
  { label: 'Exocad DentalCAD', detail: 'Leitura .dentalProject (XML)' },
  { label: 'Fresadoras 5 Eixos', detail: 'Roland · VHF · Imes-Icore' },
  { label: 'Banco SQLite 3 Local', detail: 'Backups locais e LGPD' },
  { label: 'Rede Local Wi-Fi', detail: 'PCs, tablets e celulares' },
  { label: 'PIX Banco Central', detail: 'BR Code + Copia e Cola' },
  { label: 'Windows Nativo', detail: 'Bandeja 24/7 + Auto-Start' },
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
