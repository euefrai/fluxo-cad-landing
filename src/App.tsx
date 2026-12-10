import { DentalLab3DExplorer } from './components/3d/DentalLab3DExplorer';
import { ContactCtaSection } from './components/sections/ContactCtaSection';
import { EcosystemStrip } from './components/sections/EcosystemStrip';
import { FaqSection } from './components/sections/FaqSection';
import { FeaturesBentoSection } from './components/sections/FeaturesBentoSection';
import { Footer } from './components/sections/Footer';
import { HeroSection } from './components/sections/HeroSection';
import { JarvisAiSection } from './components/sections/JarvisAiSection';
import { Navbar } from './components/sections/Navbar';
import { PersonasSecuritySection } from './components/sections/PersonasSecuritySection';
import { PricingSection } from './components/sections/PricingSection';
import { RoiCalculatorSection } from './components/sections/RoiCalculatorSection';
import { SystemShowcaseSection } from './components/sections/SystemShowcaseSection';
import { FloatingWhatsapp } from './components/ui/FloatingWhatsapp';

export function App() {
  return (
    <div className="min-h-screen bg-[#040711] text-slate-100 overflow-x-clip">
      <Navbar />
      <main>
        <HeroSection />
        <EcosystemStrip />
        <SystemShowcaseSection />
        <DentalLab3DExplorer />
        <FeaturesBentoSection />
        <JarvisAiSection />
        <RoiCalculatorSection />
        <PersonasSecuritySection />
        <PricingSection />
        <FaqSection />
        <ContactCtaSection />
      </main>
      <Footer />
      <FloatingWhatsapp />
    </div>
  );
}
