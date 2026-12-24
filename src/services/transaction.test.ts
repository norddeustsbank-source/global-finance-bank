/**
 * Unit tests for TransactionService.
 *
 * Covers deposit/withdraw/transfer success, insufficient funds, invalid accounts,
 * zero/negative amounts, and atomicity/rollback via mocked Prisma $transaction.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

const prismaMock = vi.hoisted(() => {
  const tx = {
    account: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    transaction: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  };

  return {
    tx,
    db: {
      $transaction: vi.fn(async (cb: any) => cb(tx)),
      account: tx.account,
      transaction: tx.transaction,
    },
  };
});

vi.mock('../config/database', () => ({
  db: prismaMock.db,
  default: prismaMock.db,
}));

import { TransactionService } from './transaction';

describe('TransactionService', () => {
  let service: TransactionService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new TransactionService();
    // Re-establish $transaction implementation after clearAllMocks
    prismaMock.db.$transaction.mockImplementation(async (cb: any) => cb(prismaMock.tx));
  });

  describe('transfer', () => {
    it('should transfer funds when source account has sufficient balance', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200 });
      prismaMock.tx.account.update
        .mockResolvedValueOnce({ id: 'acc-1', balance: 400 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 300 });
      prismaMock.tx.transaction.create.mockResolvedValue({
        id: 'tx-1',
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: 100,
        type: 'transfer',
      });

      // Act
      const result = await service.createTransaction({
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: 100,
        type: 'transfer',
      });

      // Assert
      expect(result).toMatchObject({ id: 'tx-1', type: 'transfer', amount: 100 });
      expect(prismaMock.db.$transaction).toHaveBeenCalledOnce();
      expect(prismaMock.tx.account.update).toHaveBeenCalledTimes(2);
      expect(prismaMock.tx.account.update).toHaveBeenNthCalledWith(1, {
        where: { id: 'acc-1' },
        data: { balance: { decrement: 100 } },
      });
      expect(prismaMock.tx.account.update).toHaveBeenNthCalledWith(2, {
        where: { id: 'acc-2' },
        data: { balance: { increment: 100 } },
      });
    });

    it('should fail when source account has insufficient funds', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 50 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200 });

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        }),
      ).rejects.toThrow('Insufficient funds');
      expect(prismaMock.tx.account.update).not.toHaveBeenCalled();
      expect(prismaMock.tx.transaction.create).not.toHaveBeenCalled();
    });

    it('should fail when source account does not exist', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200 });

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'missing',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        }),
      ).rejects.toThrow('Source account not found');
    });

    it('should fail when destination account does not exist', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500 })
        .mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'missing',
          amount: 100,
          type: 'transfer',
        }),
      ).rejects.toThrow('Destination account not found');
    });
  });

  describe('deposit', () => {
    it('should deposit funds into destination account', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce({ id: 'acc-1', balance: 100 });
      prismaMock.tx.account.update.mockResolvedValueOnce({ id: 'acc-1', balance: 300 });
      prismaMock.tx.transaction.create.mockResolvedValue({
        id: 'tx-dep',
        fromAccountId: 'acc-1',
        toAccountId: 'acc-1',
        amount: 200,
        type: 'deposit',
      });

      // Act
      const result = await service.createTransaction({
        fromAccountId: 'acc-1',
        toAccountId: 'acc-1',
        amount: 200,
        type: 'deposit',
      });

      // Assert
      expect(result).toMatchObject({ id: 'tx-dep', type: 'deposit', amount: 200 });
      expect(prismaMock.tx.account.update).toHaveBeenCalledWith({
        where: { id: 'acc-1' },
        data: { balance: { increment: 200 } },
      });
    });

    it('should fail deposit when destination account does not exist', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'missing',
          amount: 200,
          type: 'deposit',
        }),
      ).rejects.toThrow('Destination account not found');
    });
  });

  describe('withdrawal', () => {
    it('should withdraw funds when balance is sufficient', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce({ id: 'acc-1', balance: 500 });
      prismaMock.tx.account.update.mockResolvedValueOnce({ id: 'acc-1', balance: 350 });
      prismaMock.tx.transaction.create.mockResolvedValue({
        id: 'tx-wd',
        fromAccountId: 'acc-1',
        toAccountId: 'acc-1',
        amount: 150,
        type: 'withdrawal',
      });

      // Act
      const result = await service.createTransaction({
        fromAccountId: 'acc-1',
        toAccountId: 'acc-1',
        amount: 150,
        type: 'withdrawal',
      });

      // Assert
      expect(result).toMatchObject({ id: 'tx-wd', type: 'withdrawal', amount: 150 });
      expect(prismaMock.tx.account.update).toHaveBeenCalledWith({
        where: { id: 'acc-1' },
        data: { balance: { decrement: 150 } },
      });
    });

    it('should fail withdrawal when balance is insufficient', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce({ id: 'acc-1', balance: 50 });

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-1',
          amount: 150,
          type: 'withdrawal',
        }),
      ).rejects.toThrow('Insufficient funds');
      expect(prismaMock.tx.transaction.create).not.toHaveBeenCalled();
    });

    it('should fail withdrawal when source account does not exist', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce(null);

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'missing',
          toAccountId: 'missing',
          amount: 50,
          type: 'withdrawal',
        }),
      ).rejects.toThrow('Source account not found');
    });
  });

  describe('amount validation', () => {
    it('should reject zero amount', async () => {
      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 0,
          type: 'transfer',
        }),
      ).rejects.toThrow('Amount must be greater than zero');
      expect(prismaMock.db.$transaction).not.toHaveBeenCalled();
    });

    it('should reject negative amount', async () => {
      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: -25,
          type: 'transfer',
        }),
      ).rejects.toThrow('Amount must be greater than zero');
      expect(prismaMock.db.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('atomicity / rollback', () => {
    it('should run transfer inside a prisma $transaction', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200 });
      prismaMock.tx.account.update
        .mockResolvedValueOnce({ id: 'acc-1', balance: 400 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 300 });
      prismaMock.tx.transaction.create.mockResolvedValue({
        id: 'tx-atomic',
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: 100,
        type: 'transfer',
      });

      // Act
      await service.createTransaction({
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: 100,
        type: 'transfer',
      });

      // Assert
      expect(prismaMock.db.$transaction).toHaveBeenCalledTimes(1);
      expect(prismaMock.db.$transaction).toHaveBeenCalledWith(expect.any(Function));
    });

    it('should surface error and not create transaction record when update fails (rollback)', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200 });
      prismaMock.tx.account.update.mockRejectedValueOnce(new Error('DB write failed'));

      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        }),
      ).rejects.toThrow('DB write failed');
      expect(prismaMock.tx.transaction.create).not.toHaveBeenCalled();
    });
  });

  describe('ownership', () => {
    it('should reject transfer when the source account belongs to another user', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500, userId: 'other-user' })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200, userId: 'user-1' });

      // Act & Assert
      await expect(
        service.createTransaction(
          {
            fromAccountId: 'acc-1',
            toAccountId: 'acc-2',
            amount: 100,
            type: 'transfer',
          },
          'user-1',
        ),
      ).rejects.toMatchObject({ statusCode: 404, message: 'Source account not found' });
      expect(prismaMock.tx.account.update).not.toHaveBeenCalled();
      expect(prismaMock.tx.transaction.create).not.toHaveBeenCalled();
    });

    it('should reject deposit into an account that belongs to another user', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce({
        id: 'acc-2',
        balance: 0,
        userId: 'other-user',
      });

      // Act & Assert
      await expect(
        service.createTransaction(
          { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: 50, type: 'deposit' },
          'user-1',
        ),
      ).rejects.toMatchObject({ statusCode: 404, message: 'Destination account not found' });
      expect(prismaMock.tx.account.update).not.toHaveBeenCalled();
    });

    it('should allow transfer between accounts owned by the user', async () => {
      // Arrange
      prismaMock.tx.account.findUnique
        .mockResolvedValueOnce({ id: 'acc-1', balance: 500, userId: 'user-1' })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 200, userId: 'user-1' });
      prismaMock.tx.account.update
        .mockResolvedValueOnce({ id: 'acc-1', balance: 400 })
        .mockResolvedValueOnce({ id: 'acc-2', balance: 300 });
      prismaMock.tx.transaction.create.mockResolvedValue({ id: 'tx-own', type: 'transfer' });

      // Act
      const result = await service.createTransaction(
        {
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 100,
          type: 'transfer',
        },
        'user-1',
      );

      // Assert
      expect(result).toMatchObject({ id: 'tx-own', type: 'transfer' });
      expect(prismaMock.tx.account.update).toHaveBeenCalledTimes(2);
    });
  });

  describe('domain error status codes', () => {
    it('should map insufficient funds to a 422 domain error', async () => {
      // Arrange
      prismaMock.tx.account.findUnique.mockResolvedValueOnce({
        id: 'acc-1',
        balance: 10,
        userId: 'user-1',
      });

      // Act & Assert
      await expect(
        service.createTransaction(
          { fromAccountId: 'acc-1', toAccountId: 'acc-1', amount: 100, type: 'withdrawal' },
          'user-1',
        ),
      ).rejects.toMatchObject({ statusCode: 422, message: 'Insufficient funds' });
      expect(prismaMock.tx.transaction.create).not.toHaveBeenCalled();
    });

    it('should map a missing account to a 404 domain error', async () => {
      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'missing',
          toAccountId: 'also-missing',
          amount: 10,
          type: 'transfer',
        }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('should map a non-positive amount to a 422 domain error', async () => {
      // Act & Assert
      await expect(
        service.createTransaction({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount: 0,
          type: 'transfer',
        }),
      ).rejects.toMatchObject({ statusCode: 422 });
      expect(prismaMock.db.$transaction).not.toHaveBeenCalled();
    });
  });

  describe('getTransactions', () => {
    it('should list transactions where the user is sender or receiver', async () => {
      // Arrange
      prismaMock.db.transaction.findMany.mockResolvedValue([
        { id: 'tx-1', amount: 100, type: 'transfer' },
      ]);

      // Act
      const result = await service.getTransactions('user-1');

      // Assert
      expect(prismaMock.db.transaction.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { fromAccount: { is: { userId: 'user-1' } } },
            { toAccount: { is: { userId: 'user-1' } } },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toEqual([{ id: 'tx-1', amount: 100, type: 'transfer' }]);
    });
  });
});
