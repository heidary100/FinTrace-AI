export interface SecFiling {
  accessionNumber: string;
  filingDate: string;
  reportDate: string;
  form: string;
  primaryDocument: string;
  url: string;
  urlPrimaryDocument: string;
  size: number;
}

export interface Latest10KResult {
  ticker: string;
  companyName: string;
  cik: string;
  filing: SecFiling;
}

export interface FilingDocument {
  ticker: string;
  filing: SecFiling;
  content: string;
  contentLength: number;
}

export interface RiskFactorsSection {
  ticker: string;
  filingDate: string;
  section: string;
  content: string;
  contentLength: number;
}

export interface ManagementDiscussionSection {
  ticker: string;
  filingDate: string;
  section: string;
  content: string;
  contentLength: number;
}

export interface FinancialStatementsSection {
  ticker: string;
  filingDate: string;
  section: string;
  content: string;
  contentLength: number;
}

export interface SecError {
  code: string;
  message: string;
  status: number;
}
