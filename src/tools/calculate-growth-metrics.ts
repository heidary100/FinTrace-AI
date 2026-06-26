interface GrowthInput {
  ticker: string;
  periods: { label: string; revenue?: number; netIncome?: number; totalAssets?: number }[];
}

interface GrowthMetrics {
  ticker: string;
  revenueGrowth: {
    latestYoY: number | null;
    averageYoY: number | null;
    cagr: number | null;
  };
  netIncomeGrowth: {
    latestYoY: number | null;
    averageYoY: number | null;
    cagr: number | null;
  };
  assetGrowth: {
    latestYoY: number | null;
    averageYoY: number | null;
    cagr: number | null;
  };
}

const safeGrowth = (current: number | null | undefined, prior: number | null | undefined): number | null => {
  if (current == null || prior == null || prior === 0) return null;
  return Math.round(((current - prior) / Math.abs(prior)) * 10000) / 100;
};

const safeCagr = (end: number | null | undefined, start: number | null | undefined, years: number): number | null => {
  if (end == null || start == null || start <= 0 || years <= 0) return null;
  const ratio = end / start;
  const cagr = (Math.pow(ratio, 1 / years) - 1) * 100;
  return Math.round(cagr * 100) / 100;
};

export function calculateGrowthMetrics(input: GrowthInput): GrowthMetrics {
  const { ticker, periods } = input;

  const values = (key: keyof typeof periods[0]) => periods.map((p) => p[key] as number | undefined);

  const revenueValues = values("revenue");
  const netIncomeValues = values("netIncome");
  const assetValues = values("totalAssets");

  const latestYoY = (vals: (number | undefined)[]) => (vals.length >= 2 ? safeGrowth(vals[vals.length - 1], vals[vals.length - 2]) : null);

  const avgYoY = (vals: (number | undefined)[]) => {
    const rates = [];
    for (let i = 1; i < vals.length; i++) {
      const r = safeGrowth(vals[i], vals[i - 1]);
      if (r !== null) rates.push(r);
    }
    if (rates.length === 0) return null;
    return Math.round((rates.reduce((a, b) => a + b, 0) / rates.length) * 100) / 100;
  };

  const cagr = (vals: (number | undefined)[], years: number) => safeCagr(vals[vals.length - 1], vals[0], years);

  return {
    ticker: ticker.toUpperCase(),
    revenueGrowth: {
      latestYoY: latestYoY(revenueValues),
      averageYoY: avgYoY(revenueValues),
      cagr: cagr(revenueValues, periods.length - 1),
    },
    netIncomeGrowth: {
      latestYoY: latestYoY(netIncomeValues),
      averageYoY: avgYoY(netIncomeValues),
      cagr: cagr(netIncomeValues, periods.length - 1),
    },
    assetGrowth: {
      latestYoY: latestYoY(assetValues),
      averageYoY: avgYoY(assetValues),
      cagr: cagr(assetValues, periods.length - 1),
    },
  };
}
