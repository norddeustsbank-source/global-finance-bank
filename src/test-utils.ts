/**
 * Test utilities and factory functions for test data.
 * 
 * Following the patterns from test-planning.md:
 * - createMockUser: Default user factory for tests
 * - createMockAccount: Default account factory for tests
 * - createMockTransaction: Default transaction factory for tests
 */

// Mock Prisma types for test utilities
type MockUser = {
  id: string;
  email: string;
  password: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
};

type MockAccount = {
  id: string;
  userId: string;
  balance: number;
  currency: string;
  isActive: boolean;
  createdAt: Date;
};

type MockTransaction = {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  type: 'transfer' | 'deposit' | 'withdrawal';
  status: 'pending' | 'completed' | 'failed';
  createdAt: Date;
};

/**
 * Creates a mock user with optional overrides.
 * @param overrides Partial user properties to override
 * @returns A mock user object
 */
export function createMockUser(overrides: Partial<MockUser> = {}): MockUser {
  return {
    id: 'user-123',
    email: 'test@example.com',
    password: '$2b$10$fakehash',
    role: 'user',
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  };
}

/**
 * Creates a mock account with optional overrides.
 * @param overrides Partial account properties to override
 * @returns A mock account object
 */
export function createMockAccount(overrides: Partial<MockAccount> = {}): MockAccount {
  return {
    id: 'acc-123',
    userId: 'user-123',
    balance: 1000,
    currency: 'USD',
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  };
}

/**
 * Creates a mock transaction with optional overrides.
 * @param overrides Partial transaction properties to override
 * @returns A mock transaction object
 */
export function createMockTransaction(overrides: Partial<MockTransaction> = {}): MockTransaction {
  return {
    id: 'txn-123',
    fromAccountId: 'acc-123',
    toAccountId: 'acc-456',
    amount: 100,
    type: 'transfer',
    status: 'completed',
    createdAt: new Date(),
    ...overrides,
  };
}

/**
 * Creates a mock user with a specific email (common test pattern).
 * @param email The user's email address
 * @returns A mock user object with the specified email
 */
export function createMockUserWithEmail(email: string): MockUser {
  return createMockUser({ email });
}

/**
 * Creates a mock account with a specific balance.
 * @param balance The account balance
 * @returns A mock account object with the specified balance
 */
export function createMockAccountWithBalance(balance: number): MockAccount {
  return createMockAccount({ balance });
}

/**
 * Creates a mock transaction with a specific amount.
 * @param amount The transaction amount
 * @returns A mock transaction object with the specified amount
 */
export function createMockTransactionWithAmount(amount: number): MockTransaction {
  return createMockTransaction({ amount });
}