import * as dotenv from "dotenv";
import path from "path";
import { NativeConnection, Worker } from "@temporalio/worker";
import * as activities from "./activities/email";

dotenv.config();

const env = (key: string, fallback: string) => process.env[key] ?? fallback;

async function run() {
  const address = env("TEMPORAL_ADDRESS", "localhost:7233");
  const namespace = env("TEMPORAL_NAMESPACE", "default");
  const taskQueue = env("TEMPORAL_TASK_QUEUE", "cadence-task-queue");

  const connection = await NativeConnection.connect({ address });
  const workflowsPath = path.resolve(process.cwd(), "src", "workflows", "index.ts");

  const worker = await Worker.create({
    connection,
    namespace,
    taskQueue,
    workflowsPath,
    activities,
  });

  // eslint-disable-next-line no-console
  console.log(`[worker] connected to ${address} namespace=${namespace} taskQueue=${taskQueue}`);

  await worker.run();
}

run().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("[worker] failed to start", err);
  process.exit(1);
});
