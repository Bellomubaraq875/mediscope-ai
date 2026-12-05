import { HeroSection } from '@/components/landing/hero-section';
import { Faq, Features, HowItWorks, ProductIntro, SafetyPrivacy } from '@/components/landing/landing-sections';

export default function Home() {
  return (
    <>
      <HeroSection />
      <ProductIntro />
      <HowItWorks />
      <Features />
      <SafetyPrivacy />
      <Faq />
    </>
  );
}
