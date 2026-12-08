import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ClaimStatus, Role } from '@prisma/client';
import { Request, Response } from 'express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthenticatedUser } from '../auth/auth.types';
import { ACCESS_TOKEN_COOKIE, JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  ClaimsService,
  MAX_CLAIM_EVIDENCE_FILES,
  MAX_CLAIM_EVIDENCE_SIZE_BYTES,
} from './claims.service';
import {
  AdminDecideClaimDto,
  EscalateClaimDto,
  OpenClaimDto,
  RespondClaimDto,
} from './dto/claims.dto';

const evidenceMulterOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: MAX_CLAIM_EVIDENCE_SIZE_BYTES,
    files: MAX_CLAIM_EVIDENCE_FILES,
  },
};

@Controller('orders')
export class BuyerClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Post(':invoiceNo/claims')
  @UseInterceptors(FilesInterceptor('files', MAX_CLAIM_EVIDENCE_FILES, evidenceMulterOptions))
  openClaim(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') queryToken: string | undefined,
    @Body() dto: OpenClaimDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.claimsService.openClaim(invoiceNo, queryToken, dto, files);
  }

  @Get(':invoiceNo/claims')
  listOrderClaims(
    @Param('invoiceNo') invoiceNo: string,
    @Query('token') token?: string,
  ) {
    return this.claimsService.listBuyerClaims(invoiceNo, token);
  }

  @Post('claims/:id/escalate')
  escalateClaim(
    @Param('id', ParseIntPipe) id: number,
    @Query('token') queryToken: string | undefined,
    @Body() dto: EscalateClaimDto,
  ) {
    return this.claimsService.escalateByBuyer(id, queryToken, dto);
  }
}

@Controller('seller/claims')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.claimsService.listSellerClaims(user.userId);
  }

  @Post(':id/respond')
  @UseInterceptors(FilesInterceptor('files', MAX_CLAIM_EVIDENCE_FILES, evidenceMulterOptions))
  respond(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RespondClaimDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ) {
    return this.claimsService.respondBySeller(user.userId, id, dto, files);
  }

  @Post(':id/approve')
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.claimsService.approveBySeller(user.userId, id);
  }
}

@Controller('admin/claims')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminClaimsController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Get()
  list(@Query('status') status?: ClaimStatus) {
    return this.claimsService.listAdminClaims(status);
  }

  @Post(':id/decide')
  decide(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AdminDecideClaimDto,
  ) {
    return this.claimsService.decideByAdmin(id, dto);
  }
}

@Controller('claims/evidence')
export class ClaimsEvidenceController {
  constructor(private readonly claimsService: ClaimsService) {}

  @Get(':filename')
  async download(
    @Param('filename') filename: string,
    @Query('token') token: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const accessCookie = req.cookies?.[ACCESS_TOKEN_COOKIE] as
      | string
      | undefined;
    const filePath = await this.claimsService.getEvidenceFile(
      filename,
      token,
      accessCookie,
    );
    return res.sendFile(filePath);
  }
}
