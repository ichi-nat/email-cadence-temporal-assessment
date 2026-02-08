export type SendEmailArgs = {
  to: string;
  subject: string;
  body: string;
  cadenceId: string;
  cadenceName: string;
  stepId: string;
  enrollmentId: string;
};

export type SendEmailResult = {
  success: boolean;
  messageId: string;
  timestamp: number;
};
