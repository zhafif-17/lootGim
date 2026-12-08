import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { NOTIFICATIONS_QUEUE } from './notifications.constants';
import { NotificationsProcessor } from './notifications.processor';
import { NotificationsService } from './notifications.service';
import { WhatsAppAdapter } from './whatsapp.adapter';

@Global()
@Module({
  imports: [BullModule.registerQueue({ name: NOTIFICATIONS_QUEUE })],
  providers: [WhatsAppAdapter, NotificationsService, NotificationsProcessor],
  exports: [NotificationsService, WhatsAppAdapter],
})
export class NotificationsModule {}
