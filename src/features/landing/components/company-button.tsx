"use client";

import { Button } from "@/components/ui/button";
import type { Company } from "@/types";

interface CompanyButtonProps {
  company: Company;
  onSelect: (ticker: string) => void;
  disabled: boolean;
  isSelected: boolean;
}

export function CompanyButton({
  company,
  onSelect,
  disabled,
  isSelected,
}: CompanyButtonProps) {
  return (
    <Button
      variant={isSelected ? "default" : "outline"}
      size="lg"
      onClick={() => onSelect(company.ticker)}
      disabled={disabled}
      className="w-full text-base font-medium"
    >
      {company.name}
    </Button>
  );
}
