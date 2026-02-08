export type SendEmailStep = {
  id: string;
  type: "SEND_EMAIL";
  subject: string;
  body: string;
};

export type WaitStep = {
  id: string;
  type: "WAIT";
  seconds: number;
};

export type CadenceStep = SendEmailStep | WaitStep;

export type CadencePayload = {
  id: string;
  name: string;
  steps: CadenceStep[];
};

export const assertIsSteps: (input: unknown) => asserts input is CadenceStep[] = (input) => {
  if (!Array.isArray(input)) throw new Error("Cadence.steps must be an array");

  input.forEach((raw, i) => {
    const step = asObject(raw, `steps[${i}] must be an object`);
    nonEmptyString(step["id"], `steps[${i}].id must be a non-empty string`);

    const type = step["type"];
    if (type === "SEND_EMAIL") {
      string(step["subject"], `steps[${i}].subject must be a string`);
      string(step["body"], `steps[${i}].body must be a string`);
      return;
    }

    if (type === "WAIT") {
      nonNegativeNumber(step["seconds"], `steps[${i}].seconds must be a non-negative number`);
      return;
    }

    throw new Error(`steps[${i}].type must be "SEND_EMAIL" or "WAIT"`);
  });
};

export const assertIsCadencePayload: (input: unknown) => asserts input is CadencePayload = (input) => {
  const obj = asObject(input, "Cadence payload must be an object");
  nonEmptyString(obj["id"], "Cadence.id must be a non-empty string");
  nonEmptyString(obj["name"], "Cadence.name must be a non-empty string");
  assertIsSteps(obj["steps"]);
};

const asObject = (value: unknown, message: string): Record<string, unknown> => {
  if (value === null || typeof value !== "object") throw new Error(message);
  return value as Record<string, unknown>;
};

const string = (value: unknown, message: string): string => {
  if (typeof value !== "string") throw new Error(message);
  return value;
};

const nonEmptyString = (value: unknown, message: string): string => {
  const s = string(value, message);
  if (!s.trim()) throw new Error(message);
  return s;
};

const nonNegativeNumber = (value: unknown, message: string): number => {
  if (typeof value !== "number" || Number.isNaN(value) || value < 0) throw new Error(message);
  return value;
};
