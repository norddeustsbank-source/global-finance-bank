import { z } from 'zod';

export const createTransactionSchema = z.object({
  fromAccountId: z.string().trim(),
  toAccountId: z.string().trim(),
  amount: z.number().positive(),
  type: z.enum(['transfer', 'deposit', 'withdrawal']),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
