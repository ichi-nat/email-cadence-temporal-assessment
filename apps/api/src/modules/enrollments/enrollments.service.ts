import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { nanoid } from "nanoid";
import type { CadencePayload, CadenceStep, WorkflowState } from "@repo/contracts";
import { CadencesService } from "../cadences/cadences.service";
import { TemporalService } from "../temporal/temporal.service";

type EnrollmentRecord = {
  id: string;
  cadenceId: string;
  contactEmail: string;
  workflowId: string;
  createdAt: string;
};

const WORKFLOW_TYPE = "cadenceWorkflow";
const QUERY_GET_STATE = "getState";
const SIGNAL_UPDATE_CADENCE = "updateCadence";

const withTimeout = async <T,>(promise: Promise<T>, ms: number) => {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race<T>([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

@Injectable()
export class EnrollmentsService {
  private readonly enrollments = new Map<string, EnrollmentRecord>();

  constructor(
    @Inject(CadencesService) private readonly cadences: CadencesService,
    @Inject(TemporalService) private readonly temporal: TemporalService,
  ) {}

  async createEnrollment(params: { cadenceId: string; contactEmail: string }) {
    const cadence = this.cadences.getOrThrow(params.cadenceId);

    const id = `enr_${nanoid(10)}`;
    const workflowId = id;

    const client = await this.temporal.getClient();
    await client.workflow.start(WORKFLOW_TYPE, {
      taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "cadence-task-queue",
      workflowId,
      args: [
        {
          enrollmentId: id,
          contactEmail: params.contactEmail,
          cadence,
        } satisfies { enrollmentId: string; contactEmail: string; cadence: CadencePayload },
      ],
    });

    const record: EnrollmentRecord = {
      id,
      cadenceId: params.cadenceId,
      contactEmail: params.contactEmail,
      workflowId,
      createdAt: new Date().toISOString(),
    };

    this.enrollments.set(id, record);
    return record;
  }

  async getEnrollment(id: string) {
    const record = this.enrollments.get(id);
    if (!record) throw new NotFoundException("Enrollment not found");

    const handle = await this.temporal.getHandle(record.workflowId);
    const state = await this.safeGetState(handle);

    return { ...record, workflowState: state };
  }

  async updateCadenceSteps(id: string, steps: CadenceStep[]) {
    const record = this.enrollments.get(id);
    if (!record) throw new NotFoundException("Enrollment not found");

    const handle = await this.temporal.getHandle(record.workflowId);
    await handle.signal(SIGNAL_UPDATE_CADENCE as any, steps as any);

    const state = await this.safeGetState(handle);
    return { ...record, workflowState: state };
  }

  private async safeGetState(handle: any): Promise<WorkflowState | null> {
    try {
      return (await handle.query(QUERY_GET_STATE as any)) as WorkflowState;
    } catch {
      try {
        return await withTimeout(handle.result() as Promise<WorkflowState>, 750);
      } catch {
        return null;
      }
    }
  }
}
