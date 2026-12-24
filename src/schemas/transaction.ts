import { z } from 'zod';

/**
 * Money must have at most 2 decimal places.
 * An epsilon check is used instead of `multipleOf(0.01)` because binary
 * floats are not exact: 0.3 * 100 !== 30 exactly, so multipleOf rejects
 * valid amounts.
 */
export const isTwoDecimalPlaces = (value: number): boolean =>
  Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const createTransactionSchema = z.object({
  fromAccountId: z.string().trim(),
  toAccountId: z.string().trim(),
  amount: z
    .number()
    .positive()
    .refine(isTwoDecimalPlaces, { message: 'Amount must have at most 2 decimal places' }),
  type: z.enum(['transfer', 'deposit', 'withdrawal']),
});

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
