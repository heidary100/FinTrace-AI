export type CompanyTier = "tech" | "financial" | "diversified";

export interface Company {
  name: string;
  ticker: string;
  sector: string;
  description: string;
  tier: CompanyTier;
  icon: string;
  marketNote?: string;
}

export const COMPANY_TIERS: Record<CompanyTier, { label: string; description: string }> = {
  tech: {
    label: "Tier 1 — Technology",
    description: "Large-cap technology companies with significant market influence.",
  },
  financial: {
    label: "Tier 2 — Financial Credibility",
    description: "Major financial institutions and holding companies.",
  },
  diversified: {
    label: "Tier 3 — Diversification",
    description: "Established companies across energy, healthcare, and consumer goods.",
  },
};

export const COMPANIES: Company[] = [
  // ─── Tier 1: Technology ──────────────────────────────────────────
  {
    name: "Apple",
    ticker: "AAPL",
    sector: "Technology · Consumer Electronics",
    description: "Designs, manufactures, and markets smartphones, personal computers, tablets, and wearables.",
    tier: "tech",
    icon: "smartphone",
    marketNote: "Largest public company by market capitalization.",
  },
  {
    name: "Microsoft",
    ticker: "MSFT",
    sector: "Technology · Software & Cloud",
    description: "Develops, licenses, and supports software, services, devices, and cloud computing solutions.",
    tier: "tech",
    icon: "monitor",
    marketNote: "Dominant in enterprise software and cloud infrastructure.",
  },
  {
    name: "NVIDIA",
    ticker: "NVDA",
    sector: "Technology · Semiconductors",
    description: "Designs GPUs for gaming, professional visualization, data centers, and automotive markets.",
    tier: "tech",
    icon: "cpu",
    marketNote: "Leading AI accelerator and GPU manufacturer.",
  },
  {
    name: "Amazon",
    ticker: "AMZN",
    sector: "Consumer · E-commerce & Cloud",
    description: "Operates online retail marketplaces, AWS cloud services, and digital streaming platforms.",
    tier: "tech",
    icon: "shopping-bag",
  },
  {
    name: "Alphabet",
    ticker: "GOOGL",
    sector: "Technology · Internet & Search",
    description: "Provides search, advertising, cloud computing, and AI services through the Alphabet umbrella.",
    tier: "tech",
    icon: "search",
  },
  {
    name: "Meta Platforms",
    ticker: "META",
    sector: "Technology · Social & Advertising",
    description: "Operates Facebook, Instagram, WhatsApp, and Messenger; invests in AR/VR and AI research.",
    tier: "tech",
    icon: "users",
    marketNote: "Largest social media advertising platform globally.",
  },
  {
    name: "Tesla",
    ticker: "TSLA",
    sector: "Automotive · Clean Energy",
    description: "Designs and manufactures electric vehicles, energy storage systems, and solar generation.",
    tier: "tech",
    icon: "car",
  },

  // ─── Tier 2: Financial Credibility ───────────────────────────────
  {
    name: "JPMorgan Chase",
    ticker: "JPM",
    sector: "Financials · Banking",
    description: "Global financial services firm offering investment banking, asset management, and retail banking.",
    tier: "financial",
    icon: "landmark",
    marketNote: "Largest bank in the United States by assets.",
  },
  {
    name: "Goldman Sachs",
    ticker: "GS",
    sector: "Financials · Investment Banking",
    description: "Global investment banking, securities, and asset management firm serving institutional clients.",
    tier: "financial",
    icon: "landmark",
  },
  {
    name: "Bank of America",
    ticker: "BAC",
    sector: "Financials · Banking",
    description: "Multinational investment bank and financial services holding company.",
    tier: "financial",
    icon: "landmark",
  },
  {
    name: "Morgan Stanley",
    ticker: "MS",
    sector: "Financials · Investment Banking",
    description: "Global financial services firm providing investment banking, wealth management, and trading.",
    tier: "financial",
    icon: "landmark",
  },
  {
    name: "Berkshire Hathaway",
    ticker: "BRK.B",
    sector: "Financials · Conglomerate",
    description: "Diversified holding company with insurance, rail, utilities, and equity investments.",
    tier: "financial",
    icon: "building",
    marketNote: "Chaired by Warren Buffett; significant equity portfolio.",
  },

  // ─── Tier 3: Diversification ─────────────────────────────────────
  {
    name: "ExxonMobil",
    ticker: "XOM",
    sector: "Energy · Oil & Gas",
    description: "Explores, produces, refines, and markets crude oil, natural gas, and petroleum products.",
    tier: "diversified",
    icon: "fuel",
  },
  {
    name: "Johnson & Johnson",
    ticker: "JNJ",
    sector: "Healthcare · Pharmaceuticals",
    description: "Researches, develops, and manufactures pharmaceuticals, medical devices, and consumer health products.",
    tier: "diversified",
    icon: "stethoscope",
  },
  {
    name: "Pfizer",
    ticker: "PFE",
    sector: "Healthcare · Pharmaceuticals",
    description: "Discovers, develops, and distributes medicines and vaccines across therapeutic areas.",
    tier: "diversified",
    icon: "pill",
  },
  {
    name: "Coca-Cola",
    ticker: "KO",
    sector: "Consumer Staples · Beverages",
    description: "Manufactures, markets, and distributes non-alcoholic beverages and syrups worldwide.",
    tier: "diversified",
    icon: "cup-soda",
    marketNote: "One of the most recognized brands globally.",
  },
  {
    name: "Procter & Gamble",
    ticker: "PG",
    sector: "Consumer Staples · Household Products",
    description: "Manufactures and markets consumer packaged goods across beauty, grooming, health care, and fabric care.",
    tier: "diversified",
    icon: "package",
  },
];
