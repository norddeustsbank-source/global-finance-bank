/**
 * Integration tests for Account routes.
 *
 * Test file: src/routes/account.test.ts
 * Covers: Create account, list accounts, get account by ID, auth/validation behavior.
 *
 * Notes:
 * - Uses a test-local Express app that injects a mocked req.service.
 * - Mocks auth middleware to isolate route behavior (no real JWT/DB needed).
 */

import express from 'express';
import request from 'supertest';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const serviceMock = vi.hoisted(() => ({
  createAccount: vi.fn(),
  getAccounts: vi.fn(),
  getAccountById: vi.fn(),
}));

vi.mock('../middleware/auth', () => ({
  authenticate: (req: any, _res: any, next: any) => {
    req.user = { id: 'user-1', email: 'test@example.com', role: 'user' };
    next();
  },
  jwtVerify: (req: any, _res: any, next: any) => {
    req.user = { id: 'user-1', email: 'test@example.com', role: 'user' };
    next();
  },
  authorize: () => (_req: any, _res: any, next: any) => next(),
}));

import accountRouter from './account';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res, next) => {
    req.service = serviceMock;
    next();
  });
  app.use('/api/accounts', accountRouter);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  });
  return app;
}

describe('Account Routes', () => {
  const app = buildApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/accounts', () => {
    it('should create a new account for authenticated user', async () => {
      // Arrange
      serviceMock.createAccount.mockResolvedValue({
        id: 'acc-1',
        userId: 'user-1',
        balance: 0,
        currency: 'USD',
        type: 'checking',
      });

      // Act
      const response = await request(app)
        .post('/api/accounts')
        .send({ type: 'checking' })
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({
        id: 'acc-1',
        userId: 'user-1',
        balance: 0,
        currency: 'USD',
        type: 'checking',
      });
      expect(serviceMock.createAccount).toHaveBeenCalledWith({ type: 'checking' });
    });

    it('should create account without specifying type (defaults)', async () => {
      // Arrange
      serviceMock.createAccount.mockResolvedValue({
        id: 'acc-2',
        userId: 'user-1',
        balance: 0,
        currency: 'USD',
      });

      // Act
      const response = await request(app)
        .post('/api/accounts')
        .send({})
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({ id: 'acc-2', userId: 'user-1' });
      expect(serviceMock.createAccount).toHaveBeenCalledWith({});
    });

    it('should return 422 for invalid account type', async () => {
      // Act
      const response = await request(app)
        .post('/api/accounts')
        .send({ type: 'invalid-type' })
        .expect(422);

      // Assert
      expect(response.body).toHaveProperty('error');
      expect(serviceMock.createAccount).not.toHaveBeenCalled();
    });
  });

  describe('GET /api/accounts', () => {
    it('should get all accounts for authenticated user', async () => {
      // Arrange
      serviceMock.getAccounts.mockResolvedValue([
        { id: 'acc-1', userId: 'user-1', balance: 100, currency: 'USD', type: 'savings' },
      ]);

      // Act
      const response = await request(app).get('/api/accounts').expect(200);

      // Assert
      expect(response.body).toBeInstanceOf(Array);
      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toMatchObject({ id: 'acc-1', type: 'savings' });
      expect(serviceMock.getAccounts).toHaveBeenCalledOnce();
    });

    it('should return empty array when no accounts exist', async () => {
      // Arrange
      serviceMock.getAccounts.mockResolvedValue([]);

      // Act
      const response = await request(app).get('/api/accounts').expect(200);

      // Assert
      expect(response.body).toEqual([]);
    });
  });

  describe('GET /api/accounts/:id', () => {
    it('should get account by ID when authenticated', async () => {
      // Arrange
      serviceMock.getAccountById.mockResolvedValue({
        id: 'acc-99',
        userId: 'user-1',
        balance: 250,
        currency: 'USD',
        type: 'business',
      });

      // Act
      const response = await request(app).get('/api/accounts/acc-99').expect(200);

      // Assert
      expect(response.body).toMatchObject({ id: 'acc-99', type: 'business' });
      expect(serviceMock.getAccountById).toHaveBeenCalledWith('acc-99');
    });

    it('should return 404 for non-existent account', async () => {
      // Arrange
      serviceMock.getAccountById.mockResolvedValue(null);

      // Act
      const response = await request(app)
        .get('/api/accounts/non-existent-account-id')
        .expect(404);

      // Assert
      expect(response.body).toHaveProperty('error', 'Account not found');
    });
  });
});