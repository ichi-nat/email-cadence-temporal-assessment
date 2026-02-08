import type { SendEmailArgs, SendEmailResult } from "@repo/contracts";

const randomId = (prefix = "msg") => {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let out = `${prefix}_`;
  for (let i = 0; i < 12; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
};

export const sendEmail: (args: SendEmailArgs) => Promise<SendEmailResult> = async (args) => {
  // eslint-disable-next-line no-console
  console.log(
    `[worker][SEND_EMAIL] enrollment=${args.enrollmentId} step=${args.stepId} to=${args.to} subject="${args.subject}"`,
  );

  return { success: true, messageId: randomId(), timestamp: Date.now() };
};
