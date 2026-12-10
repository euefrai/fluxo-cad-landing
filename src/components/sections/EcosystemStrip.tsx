import { Cpu, Database, HardDrive, Network, QrCode, ScanLine } from 'lucide-react';

const ECOSYSTEM_ITEMS = [
  { icon: ScanLine, title: 'Exocad DentalCAD', sub: 'Leitura automática .dentalProject' },
  { icon: Cpu, title: 'Fresadoras 5 Eixos', sub: 'Roland • VHF • Imes-Icore' },
  { icon: Database, title: 'SQLite 3 Local (WAL)', sub: 'Zero dependência de nuvem' },
  { icon: Network, title: 'Rede Wi-Fi (LAN)', sub: 'PCs, tablets e celulares em sync' },
  { icon: QrCode, title: 'PIX Banco Central', sub: 'BR Code + Copia e Cola nativo' },
  { icon: HardDrive, title: 'Desktop Windows Nativo', sub: 'Bandeja 24/7 + Auto-Start + OTA' },
];

export function EcosystemStrip() {
  return (
    <section className="relative border-y border-slate-800/80 bg-slate-950/75 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center text-[11px] font-mono-tech uppercase tracking-[0.2em] text-slate-500 mb-6">
          Projetado para a arquitetura real da odontologia digital de alta performance
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {ECOSYSTEM_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-900/55 border border-slate-800/80 hover:border-cyan-500/30 transition"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
                  <Icon className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 truncate">{item.title}</div>
                  <div className="text-[10px] text-slate-400 truncate">{item.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
