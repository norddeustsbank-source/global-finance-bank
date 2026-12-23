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