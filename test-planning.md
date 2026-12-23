# Global Finance Bank Test Plan

## Overview

This test plan covers the Global Finance Bank application across 6 implementation phases, aligned with the implementation roadmap. Following TDD principles and FlowDeck testing standards, all code must achieve 80%+ line coverage.

---

## Test File Structure Organization

```
src/
├── auth/
│   ├── auth.service.ts
│   ├── auth.service.test.ts    ← Unit tests for auth service
│   ├── middleware/
│   │   └── auth.middleware.ts
│   │   └── auth.middleware.test.ts  ← Unit tests for auth middleware
│   ├── schemas/
│   │   └── auth.schema.ts
│   │   └── auth.schema.test.ts      ← Zod validation schema tests
│   └── routes/
│       └── auth.routes.ts
│           └── auth.routes.test.ts  ← Integration tests (supertest)
├── accounts/
│   ├── account.service.ts
│   ├── account.service.test.ts    ← Unit tests for account service
│   ├── account.controller.ts
│   ├── account.controller.test.ts ← Integration tests
│   └── account.repository.ts
│       └── account.repository.test.ts
├── transactions/
│   ├── transaction.service.ts
│   ├── transaction.service.test.ts← Unit tests for transaction service
│   ├── transaction.controller.ts
│   └── transaction.controller.test.ts
├── types/
│   └── index.ts
└── utils/
    └── test-utils.ts              ← Test database/setup utilities
```

### Test Conventions

- **Co-location**: Tests live beside source files (`*.test.ts`)
- **Naming**: `feature.test.ts` or `feature.service.test.ts`
- **AAA Pattern**: Every test follows Arrange-Act-Assert
- **Test Names**: `should [behavior] when [condition]`
- **Describe Blocks**: One per module/class, nested for grouping

---

## Phase 1-2 Test Plan
*(Concurrent with backend/frontend setup)*

### Unit Tests

| Module | Test File | Focus |
|--------|-----------|-------|
| Auth Service | `auth.service.test.ts` | JWT generation/verification, password hashing with bcrypt |
| Auth Middleware | `auth.middleware.test.ts` | JWT validation, token extraction, error handling |
| Zod Schemas | `auth.schema.test.ts` | Valid input passes, invalid input fails, edge cases |

### Integration Tests

| Module | Test File | Focus |
|--------|-----------|-------|
| Auth Flow | `auth.routes.test.ts` | Register, Login, Token Refresh, Logout |

### Test Database Setup

**Prisma Testing Utilities** (`test-utils.ts`):

```typescript
// test-utils.ts
import { PrismaClient } from '@prisma/client'

const globalForTest = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForTest.prisma || new PrismaClient({
  log: ['query', 'info', 'warn', 'error'],
})

prisma.$connect()

// Clean database after each test
afterEach(async () => {
  await prisma.$executeRaw`DELETE FROM "Transaction"`
  await prisma.$executeRaw`DELETE FROM "Account"`
  await prisma.$executeRaw`DELETE FROM "User"`
})

// Close at the end
afterAll(async () => {
  await prisma.$disconnect()
})
```

### Vitest Configuration (phase-1)

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest'
import path from 'path'

export default defineConfig({
  test: {
    filename: { pattern: '**.test.ts' },
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      thresholds: {
        global: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
    },
    alias: {
      '@/*': [path.resolve(__dirname, 'src/*')],
    },
    resolve: {
      alias: {
        '@/*': [path.resolve(__dirname, 'src/*')],
      },
    },
  },
})
```

### Sample Test Organizations

#### 1. Auth Service Unit Tests

```typescript
// auth.service.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { hash, compare } from 'bcrypt'
import { jwtSign, jwtVerify } from '../utils/jwt'

describe('AuthService', () => {
  let service: AuthService

  beforeEach(() => {
    service = new AuthService()
  })

  describe('hashPassword', () => {
    it('should hash password successfully', async () => {
      // Arrange
      const password = 'ValidPass123!'

      // Act
      const hashed = await service.hashPassword(password)

      // Assert
      expect(hashed).toMatch(/^\$2[AB]\$\d+\$/)
      expect(hashed.length).toBeGreaterThan(20)
    })

    it('should throw on empty password', async () => {
      // Act & Assert
      await expect(service.hashPassword('')).rejects.toThrow()
    })
  })

  describe('comparePassword', () => {
    it('should return true for matching password', async () => {
      // Arrange
      const password = 'ValidPass123!'
      const hashed = await service.hashPassword(password)

      // Act
      const match = await service.comparePassword(password, hashed)

      // Assert
      expect(match).toBe(true)
    })

    it('should return false for non-matching password', async () => {
      // Arrange
      const password = 'ValidPass123!'
      const wrongPassword = 'WrongPass123!'
      const hashed = await service.hashPassword(password)

      // Act
      const match = await service.comparePassword(wrongPassword, hashed)

      // Assert
      expect(match).toBe(false)
    })
  })

  describe('generateAuthTokens', () => {
    it('should generate access and refresh tokens', async () => {
      // Arrange
      const userId = 'user-123'

      // Act
      const tokens = service.generateAuthTokens(userId)

      // Assert
      expect(tokens.accessToken).toBeDefined()
      expect(tokens.refreshToken).toBeDefined()
      expect(typeof tokens.accessToken).toBe('string')
      expect(typeof tokens.refreshToken).toBe('string')
    })
  })
})
```

#### 2. Auth Middleware Unit Tests

```typescript
// auth.middleware.test.ts
import { describe, it, expect } from 'vitest'
import { authenticateToken } from '../middleware/auth.middleware'

describe('Auth Middleware', () => {
  describe('with valid token', () => {
    it('should attach user to request', () => {
      // Arrange
      const payload = { userId: 'user-123', role: 'user' }
      const token = jwtSign(payload)

      // Act
      const req = { headers: { authorization: `Bearer ${token}` } }
      const next = jest.fn()

      // Assert
      authenticateToken(req as any, next)
      expect(req.user).toEqual(payload)
      expect(next).toHaveBeenCalled()
    })
  })

  describe('with invalid token', () => {
    it('should return 401', () => {
      // Act
      const req = { headers: { authorization: 'Bearer invalid' } }
      const next = jest.fn()

      // Assert
      authenticateToken(req as any, next)
      expect(next).not.toHaveBeenCalled()
      // or: expect(response.status).toBe(401)
    })
  })

  describe('with missing token', () => {
    it('should return 401', () => {
      // Act
      const req = { headers: {} }
      const next = jest.fn()

      // Assert
      authenticateToken(req as any, next)
      expect(next).not.toHaveBeenCalled()
    })
  })
})
```

#### 3. Zod Validation Schema Tests

```typescript
// auth.schema.test.ts
import { describe, it, expect } from 'vitest'
import { createUserSchema, loginSchema } from '../schemas/auth.schema'

describe('Create User Schema', () => {
  it('should validate valid user data', () => {
    // Arrange
    const data = {
      email: 'test@example.com',
      password: 'ValidPass123!',
      name: 'Test User',
    }

    // Act
    const result = createUserSchema.safeParse(data)

    // Assert
    expect(result.success).toBe(true)
  })

  it('should reject invalid email format', () => {
    // Arrange
    const data = {
      email: 'not-an-email',
      password: 'ValidPass123!',
      name: 'Test User',
    }

    // Act
    const result = createUserSchema.safeParse(data)

    // Assert
    expect(result.success).toBe(false)
    expect(result.error).toBeDefined()
  })

  it('should reject passwords shorter than 8 characters', () => {
    // Act
    const data = {
      email: 'test@example.com',
      password: 'short',
      name: 'Test User',
    }

    // Assert
    const result = createUserSchema.safeParse(data)
    expect(result.success).toBe(false)
  })
})
```

#### 4. Auth Integration Tests (Supertest)

```typescript
// auth.routes.test.ts
import request from 'supertest'
import { describe, it, expect, beforeEach } from 'vitest'
import { app } from '../app'

describe('Auth Routes', () => {
  beforeEach(async () => {
    // Clear database before each test
    await prisma.account.deleteMany()
    await prisma.user.deleteMany()
  })

  describe('POST /api/auth/register', () => {
    it('should register a new user and return 201', async () => {
      // Arrange
      const userData = {
        email: 'newuser@example.com',
        password: 'ValidPass123!',
        name: 'New User',
      }

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201)

      // Assert
      expect(response.body).toHaveProperty('id')
      expect(response.body).toHaveProperty('email', 'newuser@example.com')
      expect(response.body).not.toHaveProperty('password')
      expect(response.body).toHaveProperty('token')
    })

    it('should return 400 for duplicate email', async () => {
      // Arrange
      const userData = {
        email: 'existing@example.com',
        password: 'ValidPass123!',
        name: 'Test User',
      }

      // First registration
      await request(app).post('/api/auth/register').send(userData)

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)

      // Assert
      expect(response.status).toBe(400)
      expect(response.body).toHaveProperty('error', 'Email already exists')
    })
  })

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      // Arrange
      await request(app).post('/api/auth/register').send({
        email: 'loginuser@example.com',
        password: 'ValidPass123!',
        name: 'Login User',
      })

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password: 'ValidPass123!',
        })

      // Assert
      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('token')
      expect(response.body.user).toHaveProperty('email', 'loginuser@example.com')
    })

    it('should return 401 for invalid password', async () => {
      // Arrange
      await request(app).post('/api/auth/register').send({
        email: 'passuser@example.com',
        password: 'ValidPass123!',
        name: 'Pass User',
      })

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'passuser@example.com',
          password: 'WrongPassword!',
        })

      // Assert
      expect(response.status).toBe(401)
    })
  })

  describe('POST /api/auth/refresh', () => {
    it('should refresh access token with valid refresh token', async () => {
      // Arrange - register and get refresh token
      await request(app).post('/api/auth/register').send({
        email: 'refreshuser@example.com',
        password: 'ValidPass123!',
        name: 'Refresh User',
      })

      const loginResp = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'refreshuser@example.com',
          password: 'ValidPass123!',
        })

      // Act
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: loginResp.body.refreshToken })

      // Assert
      expect(response.status).toBe(200)
      expect(response.body).toHaveProperty('token')
    })

    it('should return 401 for invalid refresh token', async () => {
      // Act
      const response = await request(app)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-token' })

      // Assert
      expect(response.status).toBe(401)
    })
  })
})
```

---

## Phase 3-5 Test Plan
*(As features are implemented)*

### Account CRUD Tests

```typescript
// account.service.test.ts
describe('AccountService', () => {
  describe('createAccount', () => {
    it('should create account with initial balance', async () => {
      // Arrange
      const userId = 'user-123'
      const initialBalance = 1000

      // Act
      const account = await service.createAccount(userId, initialBalance)

      // Assert
      expect(account.balance).toBe(initialBalance)
      expect(account.userId).toBe(userId)
    })
  })

  describe('getAccountById', () => {
    it('should return account when exists', async () => {
      // Act
      const account = await service.getAccountById('acc-123')

      // Assert
      expect(account).toBeDefined()
      expect(account.id).toBe('acc-123')
    })

    it('should return null when account does not exist', async () => {
      // Act
      const account = await service.getAccountById('non-existent')

      // Assert
      expect(account).toBeNull()
    })
  })

  describe('updateAccount', () => {
    it('should update account balance', async () => {
      // Act
      const account = await service.updateAccount('acc-123', { balance: 1500 })

      // Assert
      expect(account.balance).toBe(1500)
    })
  })

  describe('deleteAccount', () => {
    it('should soft-delete account', async () => {
      // Act
      await service.deleteAccount('acc-123')
      const account = await service.getAccountById('acc-123')

      // Assert
      expect(account).toBeDefined()
      expect(account.isActive).toBe(false)
    })
  })
})
```

### Transaction Processing Tests

```typescript
// transaction.service.test.ts
describe('TransactionService', () => {
  describe('deposit', () => {
    it('should increase account balance', async () => {
      // Arrange
      const accountId = 'acc-123'
      const amount = 500

      // Act
      const account = await service.deposit(accountId, amount)

      // Assert
      expect(account.balance).toBe(1500) // assuming starting at 1000
    })

    it('should fail for negative amount', async () => {
      // Act & Assert
      await expect(service.deposit('acc-123', -100)).rejects.toThrow()
    })
  })

  describe('withdraw', () => {
    it('should decrease account balance when sufficient funds', async () => {
      // Arrange
      const accountId = 'acc-123'
      const amount = 200

      // Act
      const account = await service.withdraw(accountId, amount)

      // Assert
      expect(account.balance).toBe(800) // assuming starting at 1000
    })

    it('should throw insufficient funds error', async () => {
      // Act & Assert
      await expect(service.withdraw('acc-123', 5000)).rejects.toThrow(
        'INSUFFICIENT_FUNDS'
      )
    })
  })

  describe('transfer', () => {
    it('should transfer funds between accounts atomically', async () => {
      // Arrange
      const fromAccountId = 'acc-123'
      const toAccountId = 'acc-456'
      const amount = 300

      // Act
      const result = await service.transfer(fromAccountId, toAccountId, amount)

      // Assert
      expect(result.fromBalance).toBe(700) // 1000 - 300
      expect(result.toBalance).toBe(1300) // 1000 + 300
    })

    it('should fail when sender has insufficient funds', async () => {
      // Act & Assert
      await expect(
        service.transfer('acc-123', 'acc-456', 5000)
      ).rejects.toThrow('INSUFFICIENT_FUNDS')
    })

    it('should fail when target account does not exist', async () => {
      // Act & Assert
      await expect(
        service.transfer('acc-123', 'non-existent', 100)
      ).rejects.toThrow('ACCOUNT_NOT_FOUND')
    })
  })
})
```

### Balance Inquiry Tests

```typescript
// balance.query.test.ts
describe('Balance Inquiry', () => {
  describe('getCurrentBalance', () => {
    it('should return correct balance', async () => {
      // Arrange
      const accountId = 'acc-123'

      // Act
      const balance = await service.getCurrentBalance(accountId)

      // Assert
      expect(balance).toBe(1000)
    })

    it('should return 0 for closed account', async () => {
      // Act
      const balance = await service.getCurrentBalance('closed-acc')

      // Assert
      expect(balance).toBe(0)
    })
  })
})
```

### Transaction History/Pagination Tests

```typescript
// transaction.history.test.ts
describe('Transaction History', () => {
  describe('getTransactionHistory', () => {
    it('should return paginated transactions', async () => {
      // Arrange - create multiple transactions
      await service.createTransaction(...)
      await service.createTransaction(...)
      await service.createTransaction(...)

      // Act - first page
      const result = await service.getTransactionHistory('acc-123', {
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.transactions).toHaveLength(3)
      expect(result.total).toBe(3)
      expect(result.page).toBe(1)
      expect(result.totalPages).toBe(1)
    })

    it('should handle empty history', async () => {
      // Act
      const result = await service.getTransactionHistory('acc-123', {
        page: 1,
        limit: 10,
      })

      // Assert
      expect(result.transactions).toHaveLength(0)
      expect(result.total).toBe(0)
    })
  })
})
```

### Edge Cases

```typescript
// transaction.edge-cases.test.ts
describe('Transaction Edge Cases', () => {
  describe('Concurrent Transactions', () => {
    it('should handle concurrent deposits correctly', async () => {
      // Arrange
      const accountId = 'acc-123'
      // Simulate multiple concurrent deposits
      const promises = Array(10).fill(null).map(() =>
        service.deposit(accountId, 10)
      )

      // Act
      const results = await Promise.all(promises)

      // Assert
      // Total should be 100 (10 * 10) assuming atomic operations
      const finalAccount = await service.getCurrentBalance(accountId)
      expect(finalAccount.balance).toBe(100)
    })
  })

  describe('Invalid Accounts', () => {
    it('should throw for non-existent account on deposit', async () => {
      // Act & Assert
      await expect(service.deposit('non-existent', 100)).rejects.toThrow(
        'ACCOUNT_NOT_FOUND'
      )
    })

    it('should throw for non-existent account on withdraw', async () => {
      // Act & Assert
      await expect(service.withdraw('non-existent', 100)).rejects.toThrow(
        'ACCOUNT_NOT_FOUND'
      )
    })
  })
})
```

---

## Testing Standards Compliance

### 80%+ Line Coverage Plan Per Phase

| Phase | Target Coverage | Focus Areas |
|-------|----------------|-------------|
| Phase 1-2 | 80% | Auth service, middleware, schemas, registration/login flow |
| Phase 3 | 80% | Account CRUD operations, basic balance inquiries |
| Phase 4 | 80% | Transaction processing (deposit/withdraw/transfer), atomicity |
| Phase 5 | 80% | Edge cases, pagination, concurrent transactions |
| Phase 6 | 80% | Full suite including all integrations and E2E critical paths |

### AAA Pattern Enforcement

All tests must follow Arrange-Act-Assert:

```typescript
it('should describe behavior when condition', async () => {
  // Arrange - set up preconditions
  const setup = { /* ... */ }

  // Act - execute the unit under test
  const result = await functionUnderTest(input)

  // Assert - verify outcome
  expect(result).toBe(expected)
})
```

### Test Naming Convention

```typescript
// ✅ Descriptive - approved
it('should return empty array when user has no orders')
it('should throw AuthError when token is expired')
it('should send welcome email after successful registration')

// ❌ Vague - avoid
it('test1')
it('works')
it('handles error')
```

### Co-location Strategy

- Unit tests: `src/module/module.service.test.ts`
- Integration tests: `src/module/module.routes.test.ts` (supertest)
- Middleware tests: `src/module/middleware/*.test.ts`
- Schema tests: `src/module/schemas/*.test.ts`

### E2E Critical User Journeys (Phase 6 Plan)

1. **Complete Onboarding**: Register → Login → Set up profile
2. **Funding**: Deposit funds → Verify balance
3. **Transactions**: Transfer to another account → View history
4. **Withdrawal**: Withdraw funds → Confirm balance update
5. **Security**: Login from new device → Token refresh → Logout

### Vitest Configuration (Complete)

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest'
import path from 'path'

export default defineConfig({
  test: {
    filename: { pattern: '**.test.{ts,tsx}' },
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      thresholds: {
        global: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
      reporter: ['text', 'json', 'html'],
    },
    alias: {
      '@/*': [path.resolve(__dirname, 'src/*')],
    },
    resolve: {
      alias: {
        '@/*': [path.resolve(__dirname, 'src/*')],
      },
      extensions: ['.ts', '.js', '.json'],
    },
    deps.orphan: true,
    threads: true,
  },
})
```

### Package.json Test Scripts

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:debug": "vitest run --debug",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate deploy",
    "db:reset": "prisma migrate reset --force"
  }
}
```

### Test Data Fixtures / Factory Pattern

**Recommend using factory functions for test data:**

```typescript
// test-utils.ts - factory patterns
export function createMockUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    password: '$2b$10$fakehash',
    role: 'user',
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  }
}

export function createMockAccount(overrides: Partial<Account> = {}): Account {
  return {
    id: 'acc-123',
    userId: 'user-123',
    balance: 1000,
    currency: 'USD',
    isActive: true,
    createdAt: new Date(),
    ...overrides,
  }
}

export function createMockTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'txn-123',
    fromAccountId: 'acc-123',
    toAccountId: 'acc-456',
    amount: 100,
    type: 'transfer',
    status: 'completed',
    createdAt: new Date(),
    ...overrides,
  }
}
```

**Usage in tests:**

```typescript
import { createMockUser, createMockAccount } from '../test-utils'

describe('Account Service', () => {
  it('should create account', async () => {
    const user = createMockUser({ email: 'test@example.com' })
    const account = createMockAccount({ balance: 500 })
    
    // Test with factory data
    const result = await service.createAccount(user.id, 500)
    expect(result.balance).toBe(500)
  })
})
```

---

## Coordination with Backend/Coder

### Backend Implementation Sequence

**Phase 1-2** (with tester):
1. Implement auth service → Write unit tests first (TDD)
2. Implement auth middleware → Write unit tests first
3. Implement Zod schemas → Write schema validation tests
4. Implement auth routes → Write integration tests (supertest)
5. Set up Prisma testing utilities

**Phase 3-5** (with tester):
1. Implement account service → Write CRUD unit tests
2. Implement transaction service → Write deposit/withdraw/transfer tests
3. Implement balance inquiries → Write balance query tests
4. Implement transaction history → Write pagination tests
5. Add edge case handling → Write edge case tests

### Frontend Coordination

- API contract tests using supertest will match frontend expectations
- Test data fixtures should match the shape expected by React components
- Edge cases should include loading/error states
- Token storage/auth flow should be tested end-to-end in E2E

---

## Getting Started

1. Initialize vitest: `npm i -D vitest @vitest/coverage-v8`
2. Initialize prisma: `npm i prisma @prisma/client`
3. Set up prisma schema and migrate
4. Create `test-planning.md` (this file)
5. Begin Phase 1 with auth service tests following Red-Green-Refactor

*Plan aligned with 6-phase implementation and FlowDeck testing standards. 80%+ coverage target enforced throughout.*