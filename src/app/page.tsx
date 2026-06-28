import {
  LandingHero,
  HowItWorks,
  ResearchContributions,
  HeroSection,
  TechPipeline,
} from "@/features/landing";

export default function Home() {
  return (
    <>
      <LandingHero />
      <HeroSection />
      <HowItWorks />
      <ResearchContributions />
      <TechPipeline />
    </>
  );
}
