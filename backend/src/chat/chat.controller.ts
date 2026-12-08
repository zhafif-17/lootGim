import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ChatService } from './chat.service';
import { CreateChatThreadDto, SendChatMessageDto } from './dto/chat.dto';

@Controller('chat')
export class PublicChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('threads')
  createThread(@Body() dto: CreateChatThreadDto) {
    return this.chatService.createThread(dto);
  }

  @Get(':token')
  getThread(@Param('token') token: string) {
    return this.chatService.getBuyerThread(token);
  }

  @Post(':token/messages')
  sendBuyerMessage(
    @Param('token') token: string,
    @Body() dto: SendChatMessageDto,
  ) {
    return this.chatService.sendBuyerMessage(token, dto);
  }
}

@Controller('seller/chat')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('threads')
  listThreads(@CurrentUser() user: AuthenticatedUser) {
    return this.chatService.listSellerThreads(user.userId);
  }

  @Post(':threadId/messages')
  sendSellerMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('threadId', ParseIntPipe) threadId: number,
    @Body() dto: SendChatMessageDto,
  ) {
    return this.chatService.sendSellerMessage(user.userId, threadId, dto);
  }
}
