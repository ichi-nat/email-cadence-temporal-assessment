import { condition, defineQuery, defineSignal, proxyActivities, setHandler } from "@temporalio/workflow";
import type { CadencePayload, CadenceStep, WorkflowState } from "@repo/contracts";
import type * as activities from "../activities/email";

export const getStateQuery = defineQuery<WorkflowState>("getState");
export const updateCadenceSignal = defineSignal<[CadenceStep[]]>("updateCadence");

const { sendEmail } = proxyActivities<typeof activities>({
  startToCloseTimeout: "30 seconds",
});

type WorkflowInput = {
  enrollmentId: string;
  contactEmail: string;
  cadence: CadencePayload;
};

export const cadenceWorkflow = async (input: WorkflowInput): Promise<WorkflowState> => {
  const state: WorkflowState = {
    status: "RUNNING",
    currentStepIndex: 0,
    stepsVersion: 1,
    steps: input.cadence.steps,
    cadenceId: input.cadence.id,
    cadenceName: input.cadence.name,
    contactEmail: input.contactEmail,
    enrollmentId: input.enrollmentId,
  };

  let updateNonce = 0;

  setHandler(getStateQuery, () => state);

  setHandler(updateCadenceSignal, (newSteps) => {
    updateNonce += 1;
    state.steps = newSteps;
    state.stepsVersion += 1;

    if (newSteps.length <= state.currentStepIndex && state.status === "RUNNING") {
      state.status = "COMPLETED";
    }
  });

  try {
    while (state.status === "RUNNING") {
      if (state.currentStepIndex >= state.steps.length) {
        state.status = "COMPLETED";
        break;
      }

      const idx = state.currentStepIndex;
      const step = state.steps[idx];

      switch (step.type) {
        case "WAIT": {
          const localNonce = updateNonce;
          const wokeEarly = await condition(
            () => updateNonce !== localNonce || state.status !== "RUNNING",
            step.seconds * 1000,
          );

          if (state.status !== "RUNNING") break;
          if (wokeEarly && updateNonce !== localNonce) continue;

          state.currentStepIndex += 1;
          break;
        }

        case "SEND_EMAIL": {
          await sendEmail({
            to: state.contactEmail,
            subject: step.subject,
            body: step.body,
            cadenceId: state.cadenceId,
            cadenceName: state.cadenceName,
            stepId: step.id,
            enrollmentId: state.enrollmentId,
          });

          state.currentStepIndex += 1;
          break;
        }

        default: {
          state.status = "FAILED";
          state.lastError = `Unknown step type ${(step as any).type}`;
          break;
        }
      }
    }
  } catch (e: any) {
    state.status = "FAILED";
    state.lastError = e?.message ?? String(e);
  }

  return state;
};
