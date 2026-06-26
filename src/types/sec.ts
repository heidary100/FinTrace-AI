export interface SecFiling {
  accessionNo: string;
  cik: string;
  ticker: string;
  companyName: string;
  companyNameLong: string;
  formType: string;
  description: string;
  filedAt: string;
  periodOfReport: string;
  linkToHtml: string;
  linkToTxt: string;
  linkToFilingDetails: string;
}

export interface SecQueryResult {
  total: { value: number };
  filings: SecFiling[];
}

export interface Latest10KResult {
  ticker: string;
  companyName: string;
  cik: string;
  filing: SecFiling;
}

export interface ExtractedSection {
  accessionNo: string;
  section: string;
  content: string;
  contentLength: number;
}

export interface XbrlStatement {
  statement: string;
  period: string;
  values: Record<string, number | null>;
}

export interface XbrlStatements {
  accessionNo: string;
  ticker: string;
  statements: XbrlStatement[];
}

export interface SecError {
  code: string;
  message: string;
  status: number;
}
