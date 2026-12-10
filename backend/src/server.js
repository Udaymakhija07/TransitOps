const app = require('./app');
const { PrismaClient } = require('@prisma/client');
const { ensureDatabaseSeeded } = require('./seedData');
require('dotenv').config();

const PORT = process.env.PORT || 5005;
const prisma = new PrismaClient();

async function start() {
  try {
    const result = await ensureDatabaseSeeded(prisma);
    if (result?.seeded) {
      console.log('Auto-seeded empty database on startup.');
    }
  } catch (err) {
    console.error('Startup seed check failed:', err.message);
  } finally {
    await prisma.$disconnect();
  }

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

start();
