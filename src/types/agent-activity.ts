export type StepStatus = "pending" | "in-progress" | "completed" | "error";

export interface ActivityStep {
  id: string;
  label: string;
  status: StepStatus;
  details?: string;
  timestamp?: number;
}

export interface AgentActivityProps {
  steps: ActivityStep[];
  title?: string;
}
