

import dotenv from 'dotenv';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client.js';

dotenv.config({
  path: `.env.${process.env.APP_ENV || 'local'}`,
});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is not configured');
}

const adapter = new PrismaMariaDb(databaseUrl);
const prisma = new PrismaClient({ adapter });

const examLanguages = [
    'English',
    'Hindi',
    'Gujarati',
    'Marathi',
    'Tamil',
    'Telugu',
    'Malayalam',
    'Bengali',
    'Kannada',
    'Punjabi',
    'Urdu',
    'Oriya',
    'Assamese',
];

async function main() {
    for (const language of examLanguages) {
        await prisma.examLanguage.upsert({
            where: {
                language: language,
            },
            update: {},
            create: {
                language,
                createdAt: new Date(),
                updatedAt: new Date(),
            },
        });
    }

    console.log(`Successfully seeded ${examLanguages.length} exam languages.`);
}

main()
    .catch((error) => {
        console.error('Exam language seed failed:', error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
