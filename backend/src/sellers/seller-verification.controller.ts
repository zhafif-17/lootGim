import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import {
  MAX_AVATAR_FILE_SIZE_BYTES,
  MAX_KTP_FILE_SIZE_BYTES,
  SellersService,
} from './sellers.service';

@Controller('seller')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerVerificationController {
  constructor(private readonly sellersService: SellersService) {}

  @Get('me')
  async getMyProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.sellersService.getMyProfile(user.userId);
  }

  @Post('verification')
  @UseInterceptors(
    FileInterceptor('ktpImage', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_KTP_FILE_SIZE_BYTES },
    }),
  )
  async submitVerification(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SubmitVerificationDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.sellersService.submitVerification(user.userId, dto, file);
  }

  @Post('avatar')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_AVATAR_FILE_SIZE_BYTES },
    }),
  )
  async uploadAvatar(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.sellersService.uploadAvatar(user.userId, file);
  }
}

@Controller('sellers')
export class PublicSellersAvatarController {
  constructor(private readonly sellersService: SellersService) {}

  @Get('avatars/:filename')
  async getAvatar(
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const filePath = await this.sellersService.getAvatarImageFile(filename);
    return res.sendFile(filePath);
  }
}
