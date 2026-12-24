import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock account service for route testing
vi.mock('../config/database', () => ({
  db: {
    account: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { db } from '../config/database';
import { AccountService } from './account';

const mockedDb = db as unknown as {
  account: {
    create: ReturnType<typeof vi.fn>;
    findUnique: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
  };
};

const mockDb = {
  account: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
  },
};

vi.resetAllMocks();

describe('createMockAccount', () => {
  it('should create a mock account object', () => {
    const createMockAccount = (overrides?: Partial<any>) => ({
      id: 'acc-1',
      type: 'checking' as const,
      balance: 0,
      userId: 'user-1',
      ...overrides,
    });

    const account = createMockAccount({ type: 'savings' });

    expect(account.id).toBe('acc-1');
    expect(account.type).toBe('savings');
    expect(account.balance).toBe(0);
    expect(account.userId).toBe('user-1');
  });

  it('should accept overrides', () => {
    const createMockAccount = (overrides?: Partial<any>) => ({
      id: 'acc-1',
      type: 'checking' as const,
      balance: 0,
      userId: 'user-1',
      ...overrides,
    });

    const account = createMockAccount({ balance: 1000 });

    expect(account.balance).toBe(1000);
    expect(account.type).toBe('checking');
  });
});

describe('createMockTransaction', () => {
  it('should create a mock transaction object', () => {
    const createMockTransaction = (overrides?: Partial<any>) => ({
      id: 'tx-1',
      fromAccountId: 'acc-1',
      toAccountId: 'acc-2',
      amount: 100,
      type: 'transfer' as const,
      createdAt: new Date(),
      ...overrides,
    });

    const transaction = createMockTransaction({ type: 'deposit' });

    expect(transaction.id).toBe('tx-1');
    expect(transaction.type).toBe('deposit');
    expect(transaction.amount).toBe(100);
  });

  it('should accept overrides', () => {
    const createMockTransaction = (overrides?: Partial<any>) => ({
      id: 'tx-1',
      fromAccountId: 'acc-1',
      toAccountId: 'acc-2',
      amount: 100,
      type: 'transfer' as const,
      createdAt: new Date(),
      ...overrides,
    });

    const transaction = createMockTransaction({ amount: 500 });

    expect(transaction.amount).toBe(500);
    expect(transaction.type).toBe('transfer');
  });
});

describe('createMockUser', () => {
  it('should create a mock user object', () => {
    const createMockUser = (overrides?: Partial<any>) => ({
      id: 'user-1',
      email: 'test@example.com',
      password: 'hashed-password',
      role: 'user',
      ...overrides,
    });

    const user = createMockUser({ role: 'admin' });

    expect(user.id).toBe('user-1');
    expect(user.email).toBe('test@example.com');
    expect(user.role).toBe('admin');
  });

  it('should accept overrides', () => {
    const createMockUser = (overrides?: Partial<any>) => ({
      id: 'user-1',
      email: 'test@example.com',
      password: 'hashed-password',
      role: 'user',
      ...overrides,
    });

    const user = createMockUser({ email: 'admin@example.com' });

    expect(user.email).toBe('admin@example.com');
    expect(user.role).toBe('user');
  });
});

describe('AccountService', () => {
  let service: AccountService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AccountService();
  });

  describe('createAccount', () => {
    it('should create an account with default balance 0 for the user', async () => {
      // Arrange
      mockedDb.account.create.mockResolvedValue({
        id: 'acc-1',
        userId: 'user-1',
        type: 'checking',
        balance: 0,
      });

      // Act
      const result = await service.createAccount('user-1', {});

      // Assert
      expect(mockedDb.account.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', type: 'checking', balance: 0 },
      });
      expect(result).toMatchObject({ id: 'acc-1', balance: 0 });
    });

    it('should create an account with the requested type', async () => {
      // Arrange
      mockedDb.account.create.mockResolvedValue({
        id: 'acc-2',
        userId: 'user-1',
        type: 'savings',
        balance: 0,
      });

      // Act
      const result = await service.createAccount('user-1', { type: 'savings' });

      // Assert
      expect(mockedDb.account.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', type: 'savings', balance: 0 },
      });
      expect(result).toMatchObject({ type: 'savings' });
    });

    it('should reject an invalid account type with a 422 domain error', async () => {
      // Act & Assert
      await expect(
        service.createAccount('user-1', { type: 'invalid' as any }),
      ).rejects.toMatchObject({ statusCode: 422, message: 'Invalid account data' });
      expect(mockedDb.account.create).not.toHaveBeenCalled();
    });
  });

  describe('getAccounts', () => {
    it('should return only the current user accounts', async () => {
      // Arrange
      mockedDb.account.findMany.mockResolvedValue([
        { id: 'acc-1', userId: 'user-1', balance: 100 },
      ]);

      // Act
      const result = await service.getAccounts('user-1');

      // Assert
      expect(mockedDb.account.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'desc' },
      });
      expect(result).toHaveLength(1);
    });
  });

  describe('getAccountById', () => {
    it('should return the account when it exists and belongs to the user', async () => {
      // Arrange
      mockedDb.account.findUnique.mockResolvedValue({
        id: 'acc-1',
        userId: 'user-1',
        balance: 50,
      });

      // Act
      const result = await service.getAccountById('user-1', 'acc-1');

      // Assert
      expect(mockedDb.account.findUnique).toHaveBeenCalledWith({ where: { id: 'acc-1' } });
      expect(result).toMatchObject({ id: 'acc-1', userId: 'user-1' });
    });

    it('should throw a 404 domain error when the account does not exist', async () => {
      // Arrange
      mockedDb.account.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(service.getAccountById('user-1', 'missing')).rejects.toMatchObject({
        statusCode: 404,
        message: 'Account not found',
      });
    });

    it('should throw a 404 domain error when the account belongs to another user', async () => {
      // Arrange
      mockedDb.account.findUnique.mockResolvedValue({
        id: 'acc-1',
        userId: 'other-user',
        balance: 50,
      });

      // Act & Assert
      await expect(service.getAccountById('user-1', 'acc-1')).rejects.toMatchObject({
        statusCode: 404,
        message: 'Account not found',
      });
    });
  });
});