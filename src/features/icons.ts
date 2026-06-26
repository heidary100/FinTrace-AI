import {
  TrendingUp,
  AlertTriangle,
  BarChart3,
  Landmark,
  Bot,
  Database,
  FileText,
  type LucideIcon,
} from "lucide-react";

export const semanticIcons = {
  finance: TrendingUp,
  risk: AlertTriangle,
  analysis: BarChart3,
  sec: Landmark,
  agent: Bot,
  data: Database,
  report: FileText,
} as const;

export type SemanticIconKey = keyof typeof semanticIcons;

export function getSemanticIcon(key: SemanticIconKey): LucideIcon {
  return semanticIcons[key];
}
