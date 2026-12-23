import { Router, Request, Response } from 'express';
import { createAccountSchema } from '../schemas/account';
import { authenticate } from '../middleware/auth';

// Minimal stub to unblock module load (original code imported body/validationResult from zod incorrectly).
const body = (_field: string) => {
  const chain: any = (_req: any, _res: any, next: any) => next();
  chain.trim = () => chain;
  chain.email = () => chain;
  chain.min = () => chain;
  chain.optional = () => chain;
  chain.enum = () => chain;
  chain.positive = () => chain;
  return chain;
};
const validationResult = (_req: any) => ({ isEmpty: () => true, array: () => [] });

const router = Router();

/**
 * POST /api/accounts
 * Create a new account for the authenticated user
 */
router.post(
  '/',
  authenticate,
  body('type').optional().enum(['checking', 'savings', 'business']),
  async (req: Request, res: Response, next) => {
    const result = createAccountSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({ error: result.error.format() });
    }

    try {
      const account = await req.service?.createAccount(result.data);
      return res.status(201).json(account);
    } catch (error: any) {
      next(error);
    }
  },
);

/**
 * GET /api/accounts
 * Get all accounts for the authenticated user
 */
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next) => {
    try {
      const accounts = await req.service?.getAccounts();
      return res.json(accounts);
    } catch (error: any) {
      next(error);
    }
  },
);

/**
 * GET /api/accounts/:id
 * Get a single account by ID
 */
router.get(
  '/:id',
  authenticate,
  async (req: Request, res: Response, next) => {
    try {
      const account = await req.service?.getAccountById(req.params.id);
      if (!account) {
        return res.status(404).json({ error: 'Account not found' });
      }
      return res.json(account);
    } catch (error: any) {
      next(error);
    }
  },
);

export default router;
