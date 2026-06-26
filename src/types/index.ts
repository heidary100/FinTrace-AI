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
}

export const COMPANIES: Company[] = [
  { name: "Apple", ticker: "AAPL" },
  { name: "Microsoft", ticker: "MSFT" },
  { name: "NVIDIA", ticker: "NVDA" },
  { name: "Tesla", ticker: "TSLA" },
  { name: "Amazon", ticker: "AMZN" },
  { name: "Google", ticker: "GOOGL" },
];
