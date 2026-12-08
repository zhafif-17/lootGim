import {
  Body,
  Controller,
  Get,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { memoryStorage } from 'multer';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SubmitVerificationDto } from './dto/submit-verification.dto';
import { MAX_KTP_FILE_SIZE_BYTES, SellersService } from './sellers.service';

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
}
