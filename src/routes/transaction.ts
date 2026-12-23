import { Router, Request, Response } from 'express';
import { createTransactionSchema } from '../schemas/transaction';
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
 * POST /api/transactions
 * Create a new transaction (transfer between accounts)
 */
router.post(
  '/',
  authenticate,
  body('fromAccountId').trim(),
  body('toAccountId').trim(),
  body('amount').positive(),
  body('type').enum(['transfer', 'deposit', 'withdrawal']),
  async (req: Request, res: Response, next) => {
    const result = createTransactionSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({ error: result.error.format() });
    }

    try {
      const transaction = await req.service?.createTransaction(result.data);
      return res.status(201).json(transaction);
    } catch (error: any) {
      next(error);
    }
  },
);

/**
 * GET /api/transactions
 * Get all transactions for the authenticated user's accounts
 */
router.get(
  '/',
  authenticate,
  async (req: Request, res: Response, next) => {
    try {
      const transactions = await req.service?.getTransactions();
      return res.json(transactions);
    } catch (error: any) {
      next(error);
    }
  },
);

export default router;
