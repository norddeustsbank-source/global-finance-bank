import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { createUserSchema, loginUserSchema } from '../schemas/user';
import { UserService } from '../services/user';
import { jwtVerify, authorize } from '../middleware/auth';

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
const userService = new UserService();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post(
  '/register',
  body('email').email().trim(),
  body('password').min(8).trim(),
  body('role').optional().enum(['user', 'admin']),
  async (req: Request, res: Response, next) => {
    const result = createUserSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({ error: result.error.format() });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    try {
      const user = await userService.create(result.data);
      return res.status(201).json({
        id: user.id,
        email: user.email,
        role: user.role,
      });
    } catch (error: any) {
      if (error.message === 'Email already exists') {
        return res.status(409).json({ error: 'Email already exists' });
      }
      next(error);
    }
  },
);

/**
 * POST /api/auth/login
 * Login user and get JWT
 */
router.post(
  '/login',
  body('email').email().trim(),
  body('password').trim(),
  async (req: Request, res: Response, next) => {
    const result = loginUserSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(422).json({ error: result.error.format() });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    try {
      const user = await userService.login(result.data.email, result.data.password);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET!,
        { expiresIn: process.env.JWT_EXPIRES_IN },
      );

      return res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
    } catch (error: any) {
      next(error);
    }
  },
);

/**
 * GET /api/auth/me
 * Get current user info (protected)
 */
router.get(
  '/me',
  jwtVerify,
  authorize('user', 'admin'),
  async (req: Request, res: Response) => {
    const user = req.user;
    return res.json({
      id: user?.id,
      email: user?.email,
      role: user?.role,
    });
  },
);

export default router;
