import type { CadenceStep } from "./cadence";

export type WorkflowStatus = "RUNNING" | "COMPLETED" | "FAILED";

export type WorkflowState = {
  status: WorkflowStatus;
  currentStepIndex: number;
  stepsVersion: number;
  steps: CadenceStep[];
  cadenceId: string;
  cadenceName: string;
  contactEmail: string;
  enrollmentId: string;
  lastError?: string;
};
