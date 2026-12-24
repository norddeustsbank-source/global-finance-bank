/**
 * Integration tests for Transaction routes.
 *
 * Test file: src/routes/transaction.test.ts
 * Covers: create transaction (transfer/deposit/withdrawal) and validation behavior.
 *
 * Notes:
 * - Uses a test-local Express app that injects a mocked req.service.
 * - Mocks auth middleware to isolate route behavior.
 * - "Insufficient funds" is surfaced as a service error through the route's error handler.
 */

import express from 'express';
import request from 'supertest';
import { describe, it, expect, beforeEach, vi } from 'vitest';

const serviceMock = vi.hoisted(() => ({
  createTransaction: vi.fn(),
  getTransactions: vi.fn(),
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

import transactionRouter from './transaction';

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use((req: any, _res, next) => {
    req.service = serviceMock;
    next();
  });
  app.use('/api/transactions', transactionRouter);
  app.use((err: any, _req: any, res: any, _next: any) => {
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  });
  return app;
}

describe('Transaction Routes', () => {
  const app = buildApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/transactions', () => {
    describe('successful transactions', () => {
      it('should complete a transfer between authenticated accounts', async () => {
        // Arrange
        serviceMock.createTransaction.mockResolvedValue({
          id: 'tx-1',
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        });

        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: 100,
            type: 'transfer',
          })
          .expect(201);

        // Assert
        expect(response.body).toMatchObject({
          id: 'tx-1',
          amount: 100,
          type: 'transfer',
        });
        expect(serviceMock.createTransaction).toHaveBeenCalledWith({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        });
      });

      it('should handle deposit transaction', async () => {
        // Arrange
        serviceMock.createTransaction.mockResolvedValue({
          id: 'tx-2',
          fromAccountId: 'acc-1',
          toAccountId: 'acc-1',
          amount: 500,
          type: 'deposit',
        });

        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-1',
            amount: 500,
            type: 'deposit',
          })
          .expect(201);

        // Assert
        expect(response.body).toMatchObject({ id: 'tx-2', amount: 500, type: 'deposit' });
      });

      it('should handle withdrawal transaction', async () => {
        // Arrange
        serviceMock.createTransaction.mockResolvedValue({
          id: 'tx-3',
          fromAccountId: 'acc-1',
          toAccountId: 'acc-1',
          amount: 500,
          type: 'withdrawal',
        });

        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-1',
            amount: 500,
            type: 'withdrawal',
          })
          .expect(201);

        // Assert
        expect(response.body).toMatchObject({ id: 'tx-3', amount: 500, type: 'withdrawal' });
      });
    });

    describe('funds validation', () => {
      it('should reject transfer with insufficient funds', async () => {
        // Arrange
        serviceMock.createTransaction.mockRejectedValue(new Error('Insufficient funds'));

        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: 999999,
            type: 'transfer',
          })
          .expect(500);

        // Assert
        expect(response.body).toHaveProperty('error', 'Insufficient funds');
      });

      it('should reject transfer with negative amount', async () => {
        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: -100,
            type: 'transfer',
          })
          .expect(422);

        // Assert
        expect(response.body).toHaveProperty('error');
        expect(serviceMock.createTransaction).not.toHaveBeenCalled();
      });

      it('should reject transfer with missing required fields', async () => {
        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            amount: 100,
            type: 'transfer',
          })
          .expect(422);

        // Assert
        expect(response.body).toHaveProperty('error');
        expect(serviceMock.createTransaction).not.toHaveBeenCalled();
      });

      it('should reject an amount with more than 2 decimal places', async () => {
        // Act
        const response = await request(app)
          .post('/api/transactions')
          .send({
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: 100.999,
            type: 'transfer',
          })
          .expect(422);

        // Assert
        expect(response.body).toHaveProperty('error');
        expect(serviceMock.createTransaction).not.toHaveBeenCalled();
      });
    });
  });

  describe('GET /api/transactions', () => {
    it('should return transactions for authenticated user accounts', async () => {
      // Arrange
      serviceMock.getTransactions.mockResolvedValue([
        { id: 'tx-1', amount: 100, type: 'transfer' },
      ]);

      // Act
      const response = await request(app).get('/api/transactions').expect(200);

      // Assert
      expect(response.body).toEqual([{ id: 'tx-1', amount: 100, type: 'transfer' }]);
      expect(serviceMock.getTransactions).toHaveBeenCalledOnce();
    });
  });
});