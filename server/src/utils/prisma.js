import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

let prismaInstance;

try {
  prismaInstance = new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });
} catch (error) {
  console.warn('[Prisma Initialization Warning]: Client initialization deferred until generated or DB configured.');
}

export const prisma = prismaInstance;
export default prisma;
