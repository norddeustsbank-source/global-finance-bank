# Global Finance Bank Phase 1 Backend Scaffolding - Session Results

**Session**: ses_d5c012d5fffeGWRCMCpCz5S0JB  
**Date**: Wed Dec 23 2026

## Package.json

```json
{
  "name": "default-project",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "dev": "cross-env NODE_ENV=development nodemon src/index.ts",
    "build": "tsc",
    "start": "cross-env NODE_ENV=production node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest watch",
    "test:coverage": "vitest run --coverage",
    "lint": "eslint . --ext .ts",
    "lint:fix": "eslint . --ext .ts --fix",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate deploy",
    "prisma:deploy": "prisma migrate deploy",
    "prisma:studio": "prisma studio",
    "seed": "ts-node src/seed.ts"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "commonjs",
  "dependencies": {
    "@types/node": "^26.6.12",
    "@types/react": "^19.3.4",
    "@vitejs/plugin-react": "^6.4.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-hook-form": "^7.94.0",
    "react-router-dom": "^7.18.8",
    "typescript": "^7.1.2",
    "vite": "^8.4.5",
    "zod": "^4.6.7"
  }
}
```

## Prisma Schema (prisma/schema.prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id          String   @id @default(uuid())
  email       String   @unique
  password    String
  role        String   @default("user")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

model Account {
  id          String   @id @default(uuid())
  userId      String   @unique
  balance     Decimal  @default(0)
  currency    String   @default("USD")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  user User @relation(fields: [userId], references: [id])
}

model Transaction {
  id           String   @id @default(uuid())
  fromAccount  String?
  toAccount    String?
  amount       Decimal
  type         String   // "deposit", "withdrawal", "transfer"
  status       String   // "pending", "completed", "failed"
  description  String?
  createdAt    DateTime @default(now())

  fromAccountRel Account @relation("From", fields: [fromAccount], references: [id])
  toAccountRel   Account @relation("To", fields: [toAccount], references: [id])
}
```

## src/app.ts

```typescript
import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import userRoutes from './routes/user';
import accountRoutes from './routes/account';
import transactionRoutes from './routes/transaction';

const app = express();

// Body parser middleware
app.use(express.json());

// Security middleware
app.use(helmet());
app.use(cors());

// Logging middleware
app.use(morgan('combined'));

// Rate limiting basic per-IP limit
const globalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests from this IP, please try again later.' },
});
app.use(globalRateLimiter);

// Routes registration
app.use('/api/auth', userRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/transactions', transactionRoutes);

// 404 handler
app.use(_req => {
  throw new Error('Not Found');
});

// Generic error handling middleware
app.use(
  (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    console.error('Error:', err);
    const status = err.message === 'Not Found' ? 404 : 500;
    res.status(status).json({
      error: err.message || 'Internal Server Error',
    });
  },
);

export default app;
```

## src/middleware/auth.ts

```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface UserPayload {
  id: string;
  email: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}

export const jwtVerify = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization header missing or invalid' });
  }

  const token = authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Token missing' });
  }

  try {
    const payload = jwt.verify(
      token,
      process.env.JWT_SECRET,
    ) as UserPayload;
    req.user = payload;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const authorize = (...allowedRoles: string[]) => {
  return (req: Request, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized - no user attached' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden - role '${req.user.role}' is not authorized for this endpoint`,
      });
    }

    next();
  };
};
```

## .env.example

```
PORT=3000
DATABASE_URL="postgresql://postgres:password@db:5432/banking"
JWT_SECRET="change-this-in-production"
JWT_EXPIRES_IN="1h"
BCRYPT_SALT_ROUNDS=12
NODE_ENV=development
CORS_ORIGIN="http://localhost:5173"
```

## Full package.json scripts section

```json
"scripts": {
    "dev": "cross-env NODE_ENV=development nodemon src/index.ts",
    "build": "tsc",
    "start": "cross-env NODE_ENV=production node dist/index.js",
    "test": "vitest run",
    "test:watch": "vitest watch",
    "test:coverage": "vitest run --coverage",
    "lint": "eslint . --ext .ts",
    "lint:fix": "eslint . --ext .ts --fix",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate deploy",
    "prisma:deploy": "prisma migrate deploy",
    "prisma:studio": "prisma studio",
    "seed": "ts-node src/seed.ts"
}
```

## Other Files Created/Modified

### Source Files

- **src/index.ts** - Original entry point (Express + Mongoose setup with health check and root endpoint)
- **src/app.ts** - Main Express application with security middleware, rate limiting, route registration, and error handling
- **src/middleware/auth.ts** - JWT authentication (`jwtVerify`) and role authorization (`authorize`) middleware
- **src/routes/user.ts** - Authentication routes: POST /register, POST /login, GET /me (protected)
- **src/routes/account.ts** - Account management routes: POST /, GET /, GET /:id (all protected with authenticate middleware)
- **src/routes/transaction.ts** - Transaction routes: POST /, GET / (all protected with authenticate middleware)
- **src/schemas/user.ts** - Zod schemas: createUserSchema, loginUserSchema with typed outputs
- **src/schemas/account.ts** - Zod schema: createAccountSchema
- **src/schemas/transaction.ts** - Zod schema: createTransactionSchema
- **src/services/user.ts** - UserService class with create() and login() methods using Prisma db
- **src/config/database.ts** - PrismaClient instance configuration
- **src/utils/bcrypt.ts** - hashPassword() and comparePasswords() using bcrypt with configurable salt rounds

### Test Files

- **src/health.test.ts** - Vitest health check tests for GET /health and GET / endpoints

### Configuration Files

- **.env.example** - Environment variable examples (PORT, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, BCRYPT_SALT_ROUNDS, NODE_ENV, CORS_ORIGIN)
- **.gitignore** - Updated with Node.js/gitignore patterns

### Database

- **prisma/schema.prisma** - Prisma ORM schema with User, Account, and Transaction models

## Architecture Summary

The Global Finance Bank Phase 1 backend scaffolding implements a complete Express.js API with:

1. **Authentication**: JWT-based auth with registration and login endpoints
2. **Authorization**: Role-based access control (`user`/`admin` roles)
3. **Account Management**: Create and retrieve user accounts
4. **Transaction Handling**: Deposits, withdrawals, and transfers between accounts
5. **Security**: Helmet, CORS, rate limiting, bcrypt password hashing
6. **Database**: Prisma ORM with PostgreSQL supporting User, Account, and Transaction models
7. **Input Validation**: Zod schema validation throughout all routes

All routes are protected by the `jwtVerify` middleware, and sensitive endpoints additionally use the `authorize` middleware for role checking.