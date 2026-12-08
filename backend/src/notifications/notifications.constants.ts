export const NOTIFICATIONS_QUEUE = 'notifications';
export const JOB_SEND_NOTIFICATION = 'send-notification';
export const NOTIFICATION_MAX_ATTEMPTS = 3;

export type NotificationChannel = 'EMAIL' | 'WHATSAPP';

export type NotificationTemplate =
  | 'payment_success'
  | 'order_delivered'
  | 'claim_opened'
  | 'claim_responded'
  | 'withdrawal_processed';

export interface NotificationJobData {
  channel: NotificationChannel;
  recipient: string;
  template: NotificationTemplate;
  subject?: string;
  body: string;
}
