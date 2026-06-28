import {
  LandingHero,
  HowItWorks,
  ResearchContributions,
  TechPipeline,
  CompanyGrid,
  ResearchDisclaimer,
} from "@/features/landing";

export default function Home() {
  return (
    <>
      <LandingHero />
      <CompanyGrid columns={4} />
      <HowItWorks />
      <ResearchContributions />
      <TechPipeline />
      <ResearchDisclaimer />
    </>
  );
}
