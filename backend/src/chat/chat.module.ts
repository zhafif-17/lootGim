import { Module } from '@nestjs/common';
import { PublicChatController, SellerChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({
  controllers: [PublicChatController, SellerChatController],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatModule {}
