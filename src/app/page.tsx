import {
  LandingHero,
  ProblemStatement,
  HowItWorks,
  ResearchContributions,
  HeroSection,
  TechPipeline,
  ResearchDisclaimer,
} from "@/features/landing";

export default function Home() {
  return (
    <>
      <LandingHero />
      <ProblemStatement />
      <HowItWorks />
      <ResearchContributions />
      <HeroSection />
      <TechPipeline />
      <ResearchDisclaimer />
    </>
  );
}
