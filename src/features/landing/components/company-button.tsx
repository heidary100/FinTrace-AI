import { Button } from "@/components/ui/button";
import type { Company } from "@/types";

interface CompanyButtonProps {
  company: Company;
}

export function CompanyButton({ company }: CompanyButtonProps) {
  return (
    <Button
      variant="outline"
      size="lg"
      className="w-full text-base font-medium"
    >
      {company.name}
    </Button>
  );
}
