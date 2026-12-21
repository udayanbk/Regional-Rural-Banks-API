
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.coerce.number().int().positive(),
  FRONTEND_URL: z.string().url(),

  DATABASE_URL: z
    .string()
    .url()
    .refine((url) => url.startsWith('mysql://'), {
      message: 'DATABASE_URL must be a valid MySQL connection URL',
    }),

  storage_path: z.string(),

  ENCRYPTION_PRIVATE_KEY: z
    .string()
    .min(1, 'ENCRYPTION_PRIVATE_KEY is required')
    .refine(
      (key) => {
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(key)) return false;

        return Buffer.from(key, 'base64').length === 32;
      },
      {
        message: 'ENCRYPTION_PRIVATE_KEY must be a valid 32-byte base64 P-256 private key',
      },
    ),
});

export function validate(config: Record<string, unknown>) {
  return envSchema.parse(config);
}
