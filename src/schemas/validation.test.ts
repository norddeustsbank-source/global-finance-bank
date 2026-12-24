/**
 * Unit tests for Zod validation schemas.
 *
 * Covers user, account, and transaction schemas.
 */

import { describe, it, expect } from 'vitest';
import { createUserSchema, loginUserSchema } from './user';
import { createAccountSchema } from './account';
import { createTransactionSchema } from './transaction';

describe('validation schemas', () => {
  describe('createUserSchema', () => {
    it('should accept valid user input', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'ValidPass123!', role: 'user' };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
        expect(result.data.role).toBe('user');
      }
    });

    it('should reject invalid email format', () => {
      // Arrange
      const input = { email: 'not-an-email', password: 'ValidPass123!' };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject short password (less than 8 characters)', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'short' };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should accept a long password when it meets minimum length', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'LongPass123!'.repeat(10) };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject missing required fields', () => {
      // Arrange
      const input = { email: 'user@example.com' };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject invalid role type', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'ValidPass123!', role: 'superadmin' };

      // Act
      const result = createUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });
  });

  describe('loginUserSchema', () => {
    it('should accept valid login input', () => {
      // Arrange
      const input = { email: 'user@example.com', password: 'any-password' };

      // Act
      const result = loginUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject invalid email on login', () => {
      // Arrange
      const input = { email: 'bad', password: 'any-password' };

      // Act
      const result = loginUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject missing password on login', () => {
      // Arrange
      const input = { email: 'user@example.com' };

      // Act
      const result = loginUserSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });
  });

  describe('createAccountSchema', () => {
    it('should accept valid account type', () => {
      // Arrange
      const input = { type: 'checking' };

      // Act
      const result = createAccountSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should accept missing type (optional)', () => {
      // Act
      const result = createAccountSchema.safeParse({});

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject invalid account type', () => {
      // Arrange
      const input = { type: 'investment' };

      // Act
      const result = createAccountSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });
  });

  describe('createTransactionSchema', () => {
    it('should accept valid transfer transaction', () => {
      // Arrange
      const input = {
        fromAccountId: 'acc-1',
        toAccountId: 'acc-2',
        amount: 100,
        type: 'transfer',
      };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(true);
    });

    it('should reject negative amount', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: -100, type: 'transfer' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject zero amount', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: 0, type: 'transfer' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject missing required fields', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', amount: 100, type: 'transfer' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject invalid transaction type', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: 100, type: 'wire' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject non-number amount', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: '100', type: 'transfer' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should reject an amount with more than 2 decimal places', () => {
      // Arrange
      const input = { fromAccountId: 'acc-1', toAccountId: 'acc-2', amount: 100.999, type: 'transfer' };

      // Act
      const result = createTransactionSchema.safeParse(input);

      // Assert
      expect(result.success).toBe(false);
    });

    it('should accept amounts with exactly 2 (or fewer) decimal places', () => {
      // Arrange — includes float values that are not exact in binary
      const inputs = [0.1, 0.1 + 0.2, 100.99, 12.34];

      // Act & Assert
      for (const amount of inputs) {
        const result = createTransactionSchema.safeParse({
          fromAccountId: 'acc-1',
          toAccountId: 'acc-2',
          amount,
          type: 'transfer',
        });
        expect(result.success).toBe(true);
      }
    });
  });
});
