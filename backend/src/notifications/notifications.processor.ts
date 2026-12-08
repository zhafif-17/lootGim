import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  JOB_SEND_NOTIFICATION,
  NOTIFICATION_MAX_ATTEMPTS,
  NOTIFICATIONS_QUEUE,
  NotificationJobData,
} from './notifications.constants';
import { NotificationsService } from './notifications.service';

@Processor(NOTIFICATIONS_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name);

  constructor(private readonly notificationsService: NotificationsService) {
    super();
  }

  async process(job: Job<NotificationJobData>): Promise<unknown> {
    if (job.name !== JOB_SEND_NOTIFICATION) {
      return null;
    }

    const attempt = (job.attemptsMade ?? 0) + 1;
    const maxAttempts = job.opts.attempts ?? NOTIFICATION_MAX_ATTEMPTS;

    this.logger.log(
      `Memproses job notifikasi ${job.data.template} via ${job.data.channel} (percobaan ${attempt}/${maxAttempts})`,
    );

    return this.notificationsService.executeDelivery(job.data, {
      attempt,
      maxAttempts,
    });
  }
}
