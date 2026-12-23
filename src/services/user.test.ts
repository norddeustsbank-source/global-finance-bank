/**
 * Unit tests for UserService following TDD Red-Green-Refactor and AAA pattern.
 *
 * Test file: src/services/user.test.ts
 * Coverage: Registration, login, password hashing, role assignment
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { hashPassword } from '../utils/bcrypt';

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
}));

vi.mock('../config/database', () => ({
  db: prismaMock,
  default: prismaMock,
}));

import { UserService } from './user';

describe('UserService', () => {
  let service: UserService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new UserService();
  });

  describe('create', () => {
    it('should register a new user with valid email and password', async () => {
      // Arrange
      const userData = {
        email: 'newuser@example.com',
        password: 'ValidPass123!',
        role: 'user',
      };
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockImplementation(async ({ data }: any) => ({
        id: 'user-1',
        ...data,
      }));

      // Act
      const result = await service.create(userData);

      // Assert
      expect(result).toEqual({
        id: 'user-1',
        email: userData.email,
        role: 'user',
      });
      expect(prismaMock.user.create).toHaveBeenCalledOnce();
      const createArg = prismaMock.user.create.mock.calls[0][0];
      expect(createArg.data.email).toBe(userData.email);
      expect(createArg.data.password).not.toBe(userData.password);
      expect(createArg.data.password).toMatch(/^\$2[aby]\$/);
    });

    it('should throw on invalid email format', async () => {
      // Arrange
      const invalidData = {
        email: 'not-an-email',
        password: 'ValidPass123!',
      };

      // Act & Assert
      await expect(service.create(invalidData)).rejects.toThrow('Invalid input data');
      expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
    });

    it('should throw on short password (less than 8 characters)', async () => {
      // Arrange
      const shortPasswordData = {
        email: 'test@example.com',
        password: 'short',
      };

      // Act & Assert
      await expect(service.create(shortPasswordData)).rejects.toThrow('Invalid input data');
    });

    it('should throw when user already exists with same email', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'existing-id',
        email: 'existing@example.com',
        password: 'hashed',
        role: 'user',
      });

      // Act & Assert
      await expect(
        service.create({
          email: 'existing@example.com',
          password: 'AnotherPass123!',
        }),
      ).rejects.toThrow('Email already exists');
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it('should assign default role "user" when no role provided', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockImplementation(async ({ data }: any) => ({
        id: 'user-2',
        ...data,
      }));

      // Act
      const result = await service.create({
        email: 'norole@example.com',
        password: 'ValidPass123!',
      });

      // Assert
      expect(result.role).toBe('user');
      expect(prismaMock.user.create.mock.calls[0][0].data.role).toBe('user');
    });

    it('should assign custom role when provided', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockImplementation(async ({ data }: any) => ({
        id: 'user-3',
        ...data,
      }));

      // Act
      const result = await service.create({
        email: 'admin@example.com',
        password: 'ValidPass123!',
        role: 'admin',
      });

      // Assert
      expect(result.role).toBe('admin');
      expect(prismaMock.user.create.mock.calls[0][0].data.role).toBe('admin');
    });
  });

  describe('login', () => {
    it('should login with correct credentials', async () => {
      // Arrange
      const password = 'ValidPass123!';
      const hashed = await hashPassword(password);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'loginuser@example.com',
        password: hashed,
        role: 'user',
      });

      // Act
      const result = await service.login('loginuser@example.com', password);

      // Assert
      expect(result).toEqual({
        id: 'user-1',
        email: 'loginuser@example.com',
        role: 'user',
      });
    });

    it('should return null when user does not exist', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.login('nonexistent@example.com', 'AnyPassword');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when password is incorrect', async () => {
      // Arrange
      const hashed = await hashPassword('CorrectPass123!');
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'loginuser@example.com',
        password: hashed,
        role: 'user',
      });

      // Act
      const result = await service.login('loginuser@example.com', 'WrongPassword123!');

      // Assert
      expect(result).toBeNull();
    });

    it('should return null when email is not registered', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Act
      const result = await service.login('unregistered@example.com', 'password');

      // Assert
      expect(result).toBeNull();
    });
  });
});