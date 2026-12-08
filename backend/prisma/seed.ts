import { PrismaClient, Role, CategoryType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const adminEmail = process.env.ADMIN_SEED_EMAIL ?? 'admin@lootgim.id';
  const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? 'Admin@1234';

  // Upsert admin user
  const passwordHash = await bcrypt.hash(adminPassword, 12);
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      passwordHash,
      name: 'Administrator',
      role: Role.ADMIN,
      locale: 'id',
    },
  });
  console.log(`Admin seeded: ${adminEmail}`);

  // Seed kategori marketplace
  const marketplaceCategories = [
    { name: 'AI & Tools', slug: 'ai-tools' },
    { name: 'Game', slug: 'game' },
    { name: 'Software', slug: 'software' },
    { name: 'Lainnya', slug: 'lainnya' },
  ];

  for (const cat of marketplaceCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        name: cat.name,
        slug: cat.slug,
        type: CategoryType.MARKETPLACE,
        platformCommissionPercent: 5.0,
      },
    });
  }
  console.log(`Kategori marketplace seeded: ${marketplaceCategories.length}`);

  // Seed kategori top-up
  const topupCategories = [
    { name: 'Pulsa', slug: 'topup-pulsa' },
    { name: 'Paket Data', slug: 'topup-paket-data' },
    { name: 'Token PLN', slug: 'topup-token-pln' },
    { name: 'Top Up Game', slug: 'topup-game' },
  ];

  for (const cat of topupCategories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        name: cat.name,
        slug: cat.slug,
        type: CategoryType.TOPUP,
        platformCommissionPercent: 0.0,
      },
    });
  }
  console.log(`Kategori top-up seeded: ${topupCategories.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
