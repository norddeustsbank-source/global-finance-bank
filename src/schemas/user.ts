import { z } from 'zod';

export const createUserSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().min(8).trim(),
  role: z.enum(['user', 'admin']).optional(),
});

export const loginUserSchema = z.object({
  email: z.string().email().trim(),
  password: z.string().trim(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type LoginUserInput = z.infer<typeof loginUserSchema>;
