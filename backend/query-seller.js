const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const seller = await prisma.seller.findUnique({
    where: { id: 1 },
    include: { user: true },
  });
  console.log(JSON.stringify(seller, null, 2));
  await prisma.$disconnect();
}

main().catch(console.error);
