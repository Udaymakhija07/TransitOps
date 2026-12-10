const { PrismaClient } = require('@prisma/client');
const { seedDatabase } = require('../src/seedData');

const prisma = new PrismaClient();

async function main() {
  await seedDatabase(prisma, { forceClean: true });
  console.log('Database seeded successfully with fleet operations data.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
