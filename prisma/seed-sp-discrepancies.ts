
import dotenv from 'dotenv';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';

dotenv.config({
  path: `.env.${process.env.APP_ENV}`,
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const adapter = new PrismaMariaDb(databaseUrl);
const prisma = new PrismaClient({ adapter });

const discrepancies = [
  'Required ID card',
  'ID card sign should be match with app form',
  'Required PAN card',
  'PAN card sign mismatch with application form,Required declaration',
  'Sign should be available on PAN',
  'Required HSC or above education proof',
  'Required first page of ID card',
  'Required Second page of ID card',
  'Required Clear image of ID card',
  'Required Clear image of PAN card',
  'Required Clear image of education proof',
  'Required Clear image of address proof',
  'Required passport-size photo',
  'Cap,Goggles,spaces not allowed, Upload proper photo',
  'If ID card is not available, required candidate details on SBI bank letter head with candidate Photo,BM sign & stamp',
  'If PAN card is not available, required Digi locker PAN Soft copy',
  'If Education proof is not available, required educational details on SBI bank letter head with BM sign & stamp',
  'Required Mass aadhar card',
  'Required both pages of address proof',
  'Required Mass Aadhar card, voter ID,driving license,electicity bill or rationing card as address proof',
  'Kindly upload proper Image of Signature',
  'Others - Please refer comment mentioned in the box below',
];

async function main() {
  let inserted = 0;
  let skipped = 0;

  for (const discrepancy of discrepancies) {
    const existing = await prisma.spDiscrepancy.findFirst({
      where: { discrepancy },
      select: { id: true },
    });

    if (existing) {
      skipped++;
      continue;
    }

    await prisma.spDiscrepancy.create({
      data: { discrepancy },
    });

    inserted++;
  }

  console.log('SP discrepancies seeded successfully');
  console.log(`Inserted: ${inserted}`);
  console.log(`Skipped: ${skipped}`);

  const savedDiscrepancies = await prisma.spDiscrepancy.findMany({
    orderBy: { id: 'asc' },
    select: {
      id: true,
      discrepancy: true,
    },
  });

  console.table(savedDiscrepancies);
}

main()
  .catch((error) => {
    console.error('SP discrepancies seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
