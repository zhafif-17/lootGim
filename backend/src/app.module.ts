import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { ClaimsModule } from './claims/claims.module';
import { FlashSalesModule } from './flash-sales/flash-sales.module';
import { NotificationsModule } from './notifications/notifications.module';
import { OrdersModule } from './orders/orders.module';
import { parseRedisConnectionOptions } from './orders/orders.constants';
import { PrismaModule } from './prisma/prisma.module';
import { ProductsModule } from './products/products.module';
import { RedisModule } from './redis/redis.module';
import { SellersModule } from './sellers/sellers.module';
import { WithdrawalsModule } from './withdrawals/withdrawals.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../.env'],
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: parseRedisConnectionOptions(
          configService.get<string>('REDIS_URL'),
        ),
      }),
    }),
    ThrottlerModule.forRoot({
      errorMessage:
        'Terlalu banyak permintaan. Silakan tunggu beberapa menit sebelum mencoba lagi.',
      throttlers: [
        {
          ttl: 60000,
          limit: 60,
        },
      ],
    }),
    PrismaModule,
    RedisModule,
    AuthModule,
    SellersModule,
    ProductsModule,
    OrdersModule,
    ClaimsModule,
    ChatModule,
    FlashSalesModule,
    NotificationsModule,
    WithdrawalsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
