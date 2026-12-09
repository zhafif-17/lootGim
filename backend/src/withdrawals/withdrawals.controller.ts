import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CreateWithdrawalDto,
  ListAdminWithdrawalsQueryDto,
  ProcessWithdrawalDto,
} from './dto/withdrawals.dto';
import { WithdrawalsService } from './withdrawals.service';

@Controller('seller/withdrawals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.SELLER)
export class SellerWithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.withdrawalsService.getSellerWithdrawals(user.userId);
  }

  @Post()
  request(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWithdrawalDto,
  ) {
    return this.withdrawalsService.requestSellerWithdrawal(user.userId, dto);
  }
}

@Controller('affiliate/withdrawals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.AFFILIATE)
export class AffiliateWithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.withdrawalsService.getAffiliateWithdrawals(user.userId);
  }

  @Post()
  request(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWithdrawalDto,
  ) {
    return this.withdrawalsService.requestAffiliateWithdrawal(user.userId, dto);
  }
}

@Controller('admin/withdrawals')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminWithdrawalsController {
  constructor(private readonly withdrawalsService: WithdrawalsService) {}

  @Get()
  list(@Query() query: ListAdminWithdrawalsQueryDto) {
    return this.withdrawalsService.listAdminWithdrawals(query.status);
  }

  @Patch(':id')
  process(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ProcessWithdrawalDto,
  ) {
    return this.withdrawalsService.processAdminWithdrawal(id, dto);
  }
}
