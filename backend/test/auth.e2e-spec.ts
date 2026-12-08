import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Role, SellerStatus } from '@prisma/client';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { Roles } from './../src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from './../src/auth/guards/jwt-auth.guard';
import { RolesGuard } from './../src/auth/guards/roles.guard';
import { PrismaService } from './../src/prisma/prisma.service';

@Controller('test-protected')
@UseGuards(JwtAuthGuard, RolesGuard)
class TestProtectedController {
  @Get('seller')
  @Roles(Role.SELLER)
  sellerOnly() {
    return { area: 'seller' };
  }

  @Get('affiliate')
  @Roles(Role.AFFILIATE)
  affiliateOnly() {
    return { area: 'affiliate' };
  }

  @Get('admin')
  @Roles(Role.ADMIN)
  adminOnly() {
    return { area: 'admin' };
  }
}

interface StoredUser {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  locale: string;
  seller?: {
    id: number;
    userId: number;
    storeName: string;
    slug: string;
    status: SellerStatus;
    verifiedBadge: boolean;
  } | null;
  affiliate?: {
    id: number;
    userId: number;
    referralCode: string;
  } | null;
}

function createInMemoryPrisma() {
  const users: StoredUser[] = [];
  let userSeq = 1;
  let sellerSeq = 1;
  let affiliateSeq = 1;

  const client = {
    $connect: async () => {},
    $disconnect: async () => {},
    onModuleInit: async () => {},
    onModuleDestroy: async () => {},
    $transaction: async <T>(cb: (tx: any) => Promise<T>): Promise<T> =>
      cb(client),
    user: {
      findUnique: async ({
        where,
      }: {
        where: { email?: string; id?: number };
      }) =>
        users.find((u) =>
          where.email ? u.email === where.email : u.id === where.id,
        ) ?? null,
      create: async ({ data }: { data: Omit<StoredUser, 'id'> }) => {
        const created: StoredUser = {
          id: userSeq++,
          ...data,
          seller: null,
          affiliate: null,
        };
        users.push(created);
        return created;
      },
    },
    seller: {
      findUnique: async ({ where }: { where: { slug?: string } }) =>
        users.find((u) => u.seller?.slug === where.slug)?.seller ?? null,
      create: async ({
        data,
      }: {
        data: {
          userId: number;
          storeName: string;
          slug: string;
          status: SellerStatus;
          verifiedBadge: boolean;
        };
      }) => {
        const seller = { id: sellerSeq++, ...data };
        const owner = users.find((u) => u.id === data.userId);
        if (owner) owner.seller = seller;
        return seller;
      },
    },
    affiliate: {
      findUnique: async ({ where }: { where: { referralCode?: string } }) =>
        users.find((u) => u.affiliate?.referralCode === where.referralCode)
          ?.affiliate ?? null,
      create: async ({
        data,
      }: {
        data: { userId: number; referralCode: string };
      }) => {
        const affiliate = { id: affiliateSeq++, ...data };
        const owner = users.find((u) => u.id === data.userId);
        if (owner) owner.affiliate = affiliate;
        return affiliate;
      },
    },
  };

  return client;
}

describe('AuthModule (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestProtectedController],
    })
      .overrideProvider(PrismaService)
      .useValue(createInMemoryPrisma())
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('registers seller, sets httpOnly cookies, enforces RolesGuard, logs in and logs out', async () => {
    const registerRes = await request(app.getHttpServer())
      .post('/api/auth/register/seller')
      .send({
        email: 'penjual@contoh.id',
        password: 'password123',
        storeName: 'Kios Voucher Dimas',
        ownerName: 'Dimas Pratama',
      })
      .expect(201);

    expect(registerRes.body.user.role).toBe('SELLER');
    expect(registerRes.body.user.seller.storeName).toBe('Kios Voucher Dimas');

    const cookies = registerRes.headers['set-cookie'] as unknown as string[];
    expect(cookies.some((c) => c.startsWith('access_token=') && c.includes('HttpOnly'))).toBe(true);
    expect(cookies.some((c) => c.startsWith('refresh_token=') && c.includes('HttpOnly'))).toBe(true);

    // Unauthenticated request blocked with 401
    await request(app.getHttpServer())
      .get('/api/test-protected/seller')
      .expect(401);

    // Seller accesses seller route -> 200
    await request(app.getHttpServer())
      .get('/api/test-protected/seller')
      .set('Cookie', cookies)
      .expect(200);

    // Seller accesses admin route -> 403
    await request(app.getHttpServer())
      .get('/api/test-protected/admin')
      .set('Cookie', cookies)
      .expect(403);

    // Logout clears cookies
    const logoutRes = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .expect(200);
    const cleared = logoutRes.headers['set-cookie'] as unknown as string[];
    expect(cleared.some((c) => c.startsWith('access_token=;'))).toBe(true);

    // Valid login succeeds
    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'penjual@contoh.id',
        password: 'password123',
      })
      .expect(200);
    expect(loginRes.body.user.email).toBe('penjual@contoh.id');
  });

  it('registers affiliate and checks affiliate role guard', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/register/affiliate')
      .send({
        email: 'aff@contoh.id',
        password: 'password123',
        name: 'Kreator Kopi',
        referralCode: 'kopidig7',
      })
      .expect(201);

    expect(res.body.user.role).toBe('AFFILIATE');
    expect(res.body.user.affiliate.referralCode).toBe('KOPIDIG7');

    const cookies = res.headers['set-cookie'] as unknown as string[];
    await request(app.getHttpServer())
      .get('/api/test-protected/affiliate')
      .set('Cookie', cookies)
      .expect(200);
    await request(app.getHttpServer())
      .get('/api/test-protected/seller')
      .set('Cookie', cookies)
      .expect(403);
  });

  it('rate limits login after 5 attempts per 15 minutes', async () => {
    for (let i = 0; i < 5; i += 1) {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'nobody@contoh.id',
          password: 'password123',
        })
        .expect(401);
    }

    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        email: 'nobody@contoh.id',
        password: 'password123',
      })
      .expect(429);
  });
});
