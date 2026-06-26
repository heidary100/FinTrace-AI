import {
  Smartphone,
  Monitor,
  Cpu,
  ShoppingBag,
  Search,
  Users,
  Car,
  Landmark,
  Building2,
  Fuel,
  Stethoscope,
  Pill,
  CupSoda,
  Package,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export const companyIcons: Record<string, LucideIcon> = {
  smartphone: Smartphone,
  monitor: Monitor,
  cpu: Cpu,
  "shopping-bag": ShoppingBag,
  search: Search,
  users: Users,
  car: Car,
  landmark: Landmark,
  building: Building2,
  fuel: Fuel,
  stethoscope: Stethoscope,
  pill: Pill,
  "cup-soda": CupSoda,
  package: Package,
};

export function getCompanyIcon(key: string): LucideIcon {
  return companyIcons[key] ?? TrendingUp;
}

export function CompanyIcon({ name, className }: { name: string; className?: string }) {
  const Icon = companyIcons[name] ?? TrendingUp;
  return <Icon className={className} />;
}
