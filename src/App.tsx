import { useEffect, useState } from 'react';
import { DentalLab3DExplorer } from './components/3d/DentalLab3DExplorer';
import { CloudAdminModal } from './components/admin/CloudAdminModal';
import {
  LifetimeCheckoutModal,
  type CheckoutPublicSettings,
  type PlanBillingOption,
} from './components/checkout/LifetimeCheckoutModal';
import { ContactCtaSection } from './components/sections/ContactCtaSection';
import { EcosystemStrip } from './components/sections/EcosystemStrip';
import { FaqSection } from './components/sections/FaqSection';
import { FeaturesBentoSection } from './components/sections/FeaturesBentoSection';
import { Footer } from './components/sections/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { FluxoAiSection } from './components/sections/FluxoAiSection';
import { Navbar } from './components/sections/Navbar';
import { PersonasSecuritySection } from './components/sections/PersonasSecuritySection';
import { PricingSection } from './components/sections/PricingSection';
import { SystemShowcaseSection } from './components/sections/SystemShowcaseSection';
import { FloatingWhatsapp } from './components/ui/FloatingWhatsapp';

const DEFAULT_CHECKOUT: CheckoutPublicSettings = {
  planTitle: 'Fluxo CAD — Plano Vitalício',
  planSubtitle:
    'Pagamento único • Código exclusivo vitalício • Sem mensalidades • Atualizações OTA em tempo real',
  monthlyEnabled: true,
  monthlyPrice: 97,
  monthlyTitle: 'Plano Mensal',
  annualEnabled: true,
  annualPrice: 897,
  annualTitle: 'Plano Anual',
  lifetimeEnabled: true,
  lifetimePrice: 497,
  pixKey: '',
  pixBeneficiary: 'VEXX Web — Fluxo CAD',
  supportWhatsapp: '5521980202308',
  installerUrl:
    'https://github.com/euefrai/fluxo-cad-landing/releases/download/v1.0.4/FluxoCAD-Setup-1.0.4.exe',
  installerVersion: '1.0.4',
};

export function App() {
  const [checkout, setCheckout] = useState<CheckoutPublicSettings>(DEFAULT_CHECKOUT);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<PlanBillingOption>('lifetime');
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    // Carrega preço, chave PIX e link do instalador sincronizados da Central na Nuvem
    fetch('/api/license/checkout-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.checkout) {
          setCheckout((prev) => ({ ...prev, ...data.checkout }));
        }
      })
      .catch(() => {
        // fallback silencioso caso rode como site estático puro
      });

    // Atalho via query string ?admin=1
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1') {
        setAdminOpen(true);
      }
    }

    // Atalho secreto de teclado: Ctrl + Shift + Alt + A
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.altKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setAdminOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#102027] overflow-x-clip">
      <Navbar installerUrl={checkout.installerUrl} />
      <main>
        <HeroSection
          installerUrl={checkout.installerUrl}
          installerVersion={checkout.installerVersion}
        />
        <EcosystemStrip />
        <SystemShowcaseSection />
        <DentalLab3DExplorer />
        <FeaturesBentoSection />
        <FluxoAiSection />
        <PersonasSecuritySection />
        <PricingSection
          checkout={checkout}
          onOpenCheckout={(plan) => {
            setCheckoutPlan(plan);
            setCheckoutOpen(true);
          }}
        />
        <FaqSection />
        <ContactCtaSection />
      </main>
      <Footer onSecretAdminTrigger={() => setAdminOpen(true)} />
      <FloatingWhatsapp />

      <LifetimeCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        checkout={checkout}
        initialPlan={checkoutPlan}
      />
      <CloudAdminModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onSettingsSynced={(next) => setCheckout((prev) => ({ ...prev, ...next }))}
      />
    </div>
  );
}
