export type CompanyTicker =
  | "AAPL"
  | "MSFT"
  | "NVDA"
  | "TSLA"
  | "AMZN"
  | "GOOGL";

export interface Company {
  name: string;
  ticker: CompanyTicker;
  sector: string;
  description: string;
}

export const COMPANIES: Company[] = [
  {
    name: "Apple",
    ticker: "AAPL",
    sector: "Technology · Consumer Electronics",
    description: "Designs, manufactures, and markets smartphones, personal computers, tablets, and wearables.",
  },
  {
    name: "Microsoft",
    ticker: "MSFT",
    sector: "Technology · Software & Cloud",
    description: "Develops, licenses, and supports software, services, devices, and cloud computing solutions.",
  },
  {
    name: "NVIDIA",
    ticker: "NVDA",
    sector: "Technology · Semiconductors",
    description: "Designs GPUs for gaming, professional visualization, data centers, and automotive markets.",
  },
  {
    name: "Tesla",
    ticker: "TSLA",
    sector: "Automotive · Clean Energy",
    description: "Designs and manufactures electric vehicles, energy storage systems, and solar generation.",
  },
  {
    name: "Amazon",
    ticker: "AMZN",
    sector: "Consumer · E-commerce & Cloud",
    description: "Operates online retail marketplaces, AWS cloud services, and digital streaming platforms.",
  },
  {
    name: "Google",
    ticker: "GOOGL",
    sector: "Technology · Internet & Search",
    description: "Provides search, advertising, cloud computing, and AI services through the Alphabet umbrella.",
  },
];
