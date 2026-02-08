import { Inject, Injectable } from "@nestjs/common";
import { Client, Connection, WorkflowHandle } from "@temporalio/client";

type TemporalConfig = {
  address: string;
  namespace: string;
};

@Injectable()
export class TemporalService {
  private connection?: Connection;
  private client?: Client;

  constructor(@Inject("TEMPORAL_CONFIG") private readonly cfg: TemporalConfig) {}

  async getClient(): Promise<Client> {
    if (this.client) return this.client;

    this.connection = await Connection.connect({ address: this.cfg.address });
    this.client = new Client({ connection: this.connection, namespace: this.cfg.namespace });
    return this.client;
  }

  async getHandle(workflowId: string): Promise<WorkflowHandle> {
    const client = await this.getClient();
    return client.workflow.getHandle(workflowId);
  }
}
