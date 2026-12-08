import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProductStatus, Role, SellerStatus, VerifyMethod } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as fs from 'fs/promises';
import * as path from 'path';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { configureApp } from './../src/app.setup';
import { PrismaService } from './../src/prisma/prisma.service';

const VALID_PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

interface InMemSeller {
  id: number;
  userId: number;
  storeName: string;
  slug: string;
  status: SellerStatus;
  verifiedBadge: boolean;
  verifyMethod: VerifyMethod | null;
  idNumberMasked: string | null;
  idImageUrl: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  rejectNote: string | null;
}

interface InMemUser {
  id: number;
  email: string;
  passwordHash: string;
  name: string;
  role: Role;
  locale: string;
  seller?: InMemSeller | null;
}

interface InMemProduct {
  id: number;
  sellerId: number;
  status: ProductStatus;
}

async function createInMemoryPrisma() {
  const adminHash = await bcrypt.hash('Admin@1234', 10);
  const users: InMemUser[] = [
    {
      id: 1,
      email: 'admin@lootgim.id',
      passwordHash: adminHash,
      name: 'Administrator',
      role: Role.ADMIN,
      locale: 'id',
      seller: null,
    },
  ];
  const sellers: InMemSeller[] = [];
  const products: InMemProduct[] = [];
  let userSeq = 2;
  let sellerSeq = 1;

  const client = {
    $connect: async () => {},
    $disconnect: async () => {},
    onModuleInit: async () => {},
    onModuleDestroy: async () => {},
    $transaction: async <T>(cb: (tx: any) => Promise<T>): Promise<T> =>
      cb(client),
    user: {
      findUnique: async ({ where }: { where: { email?: string; id?: number } }) =>
        users.find((u) =>
          where.email ? u.email === where.email : u.id === where.id,
        ) ?? null,
      create: async ({ data }: { data: Omit<InMemUser, 'id'> }) => {
        const created: InMemUser = { id: userSeq++, ...data, seller: null };
        users.push(created);
        return created;
      },
    },
    seller: {
      findUnique: async ({
        where,
      }: {
        where: { id?: number; userId?: number; slug?: string };
      }) => {
        const found =
          sellers.find((s) =>
            where.id
              ? s.id === where.id
              : where.userId
                ? s.userId === where.userId
                : s.slug === where.slug,
          ) ?? null;
        if (!found) return null;
        const user = users.find((u) => u.id === found.userId);
        return { ...found, user };
      },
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
        const created: InMemSeller = {
          id: sellerSeq++,
          userId: data.userId,
          storeName: data.storeName,
          slug: data.slug,
          status: data.status,
          verifiedBadge: data.verifiedBadge,
          verifyMethod: null,
          idNumberMasked: null,
          idImageUrl: null,
          bankName: null,
          bankAccountNumber: null,
          bankAccountName: null,
          rejectNote: null,
        };
        sellers.push(created);
        const owner = users.find((u) => u.id === data.userId);
        if (owner) owner.seller = created;
        products.push({ id: 1, sellerId: created.id, status: ProductStatus.ACTIVE });
        return created;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: number };
        data: Partial<InMemSeller>;
      }) => {
        const idx = sellers.findIndex((s) => s.id === where.id);
        sellers[idx] = { ...sellers[idx], ...data };
        return sellers[idx];
      },
    },
    product: {
      updateMany: async ({
        where,
        data,
      }: {
        where: { sellerId: number; status: { in: ProductStatus[] } };
        data: { status: ProductStatus };
      }) => {
        let count = 0;
        for (const p of products) {
          if (p.sellerId === where.sellerId && where.status.in.includes(p.status)) {
            p.status = data.status;
            count += 1;
          }
        }
        return { count };
      },
    },
    _products: products,
  };

  return client;
}

describe('Sellers Verification & Block (e2e)', () => {
  let app: INestApplication;
  let memPrisma: Awaited<ReturnType<typeof createInMemoryPrisma>>;
  const uploadedPaths: string[] = [];

  beforeEach(async () => {
    memPrisma = await createInMemoryPrisma();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(memPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    while (uploadedPaths.length > 0) {
      const rel = uploadedPaths.pop();
      if (rel) {
        await fs
          .unlink(path.resolve(process.cwd(), rel.replace(/^\//, '')))
          .catch(() => {});
      }
    }
  });

  it('handles seller KTP upload, admin verify (reject/approve), KTP view, and seller block hiding products', async () => {
    // 1. Register seller
    const regRes = await request(app.getHttpServer())
      .post('/api/auth/register/seller')
      .send({
        email: 'verif@contoh.id',
        password: 'password123',
        storeName: 'Toko Verif',
        ownerName: 'Rizky Pratama',
      })
      .expect(201);

    const sellerCookies = regRes.headers['set-cookie'] as unknown as string[];
    const sellerId = regRes.body.user.seller.id as number;

    // 2. Reject invalid file type
    await request(app.getHttpServer())
      .post('/api/seller/verification')
      .set('Cookie', sellerCookies)
      .field('verifyMethod', 'KTP')
      .field('idNumber', '3201010101011234')
      .attach('ktpImage', Buffer.from('not-an-image'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      })
      .expect(400);

    // 3. Valid KTP upload
    const verifRes = await request(app.getHttpServer())
      .post('/api/seller/verification')
      .set('Cookie', sellerCookies)
      .field('verifyMethod', 'KTP')
      .field('idNumber', '3201010101019876')
      .field('bankName', 'BCA')
      .field('bankAccountNumber', '1234567890')
      .field('bankAccountName', 'Rizky Pratama')
      .attach('ktpImage', VALID_PNG_BUFFER, {
        filename: 'ktp.png',
        contentType: 'image/png',
      })
      .expect(201);

    expect(verifRes.body.idNumberMasked).toBe('************9876');
    expect(verifRes.body.idImageUrl).toMatch(/^\/uploads\/ktp\/.*\.png$/);
    uploadedPaths.push(verifRes.body.idImageUrl);

    // 4. Seller cannot call admin endpoints -> 403
    await request(app.getHttpServer())
      .patch(`/api/admin/sellers/${sellerId}/verify`)
      .set('Cookie', sellerCookies)
      .send({ decision: 'APPROVE' })
      .expect(403);

    // 5. Admin logs in
    const adminLogin = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'admin@lootgim.id', password: 'Admin@1234' })
      .expect(200);
    const adminCookies = adminLogin.headers['set-cookie'] as unknown as string[];

    // 6. Admin rejects with short note -> 400
    await request(app.getHttpServer())
      .patch(`/api/admin/sellers/${sellerId}/verify`)
      .set('Cookie', adminCookies)
      .send({ decision: 'REJECT', rejectNote: 'buram' })
      .expect(400);

    // 7. Admin approves -> 200 & verifiedBadge true
    const approveRes = await request(app.getHttpServer())
      .patch(`/api/admin/sellers/${sellerId}/verify`)
      .set('Cookie', adminCookies)
      .send({ decision: 'APPROVE' })
      .expect(200);
    expect(approveRes.body.status).toBe('VERIFIED');
    expect(approveRes.body.verifiedBadge).toBe(true);

    // 8. Admin can retrieve uploaded KTP image
    await request(app.getHttpServer())
      .get(`/api/admin/sellers/${sellerId}/ktp`)
      .set('Cookie', adminCookies)
      .expect(200);

    // 9. Admin blocks seller -> status BLOCKED and active products hidden
    const blockRes = await request(app.getHttpServer())
      .patch(`/api/admin/sellers/${sellerId}/block`)
      .set('Cookie', adminCookies)
      .send({ reason: 'Melanggar ketentuan produk digital' })
      .expect(200);

    expect(blockRes.body.seller.status).toBe('BLOCKED');
    expect(blockRes.body.seller.verifiedBadge).toBe(false);
    expect(blockRes.body.hiddenProductsCount).toBe(1);
    expect(memPrisma._products[0].status).toBe('HIDDEN');
  });
});
