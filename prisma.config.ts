// prisma.config.ts
import { defineConfig } from '@prisma/config';
import * as dotenv from 'dotenv';

dotenv.config()

const url = process.env.DATABASE_URL || '';

export default defineConfig({
  datasource: {
    url: url,
  },
 migrations: {
    // Pakai npx tsx langsung biasanya lebih stabil di Windows
    seed: 'npx tsx prisma/seed.ts',
  },
});