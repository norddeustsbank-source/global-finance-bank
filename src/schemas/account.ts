import { z } from 'zod';

export const createAccountSchema = z.object({
  type: z.enum(['checking', 'savings', 'business']).optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
