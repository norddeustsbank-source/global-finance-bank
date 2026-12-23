/**
 * Integration tests for Auth routes following AAA pattern and supertest conventions.
 *
 * Test file: src/routes/auth.test.ts
 * Covers: Register, Login, Me (protected endpoint)
 *
 * Notes:
 * - Mocks Prisma DB layer so tests run without a real database.
 * - Uses real bcrypt hashing/compare for realistic password behavior.
 */

import request from 'supertest';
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

import { app } from '../app';

describe('Auth Routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
    process.env.JWT_EXPIRES_IN = '1h';
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user and return 201', async () => {
      // Arrange
      const userData = {
        email: 'newuser@example.com',
        password: 'ValidPass123!',
        name: 'New User',
      };
      prismaMock.user.findUnique.mockResolvedValue(null);
      prismaMock.user.create.mockResolvedValue({
        id: 'user-1',
        email: userData.email,
        password: 'hashed-password',
        role: 'user',
      });

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData)
        .expect(201);

      // Assert
      expect(response.body).toMatchObject({
        id: 'user-1',
        email: 'newuser@example.com',
        role: 'user',
      });
      expect(response.body).not.toHaveProperty('password');
      expect(prismaMock.user.create).toHaveBeenCalledOnce();
    });

    it('should return 422 for invalid email format', async () => {
      // Arrange
      const invalidEmailData = {
        email: 'not-an-email',
        password: 'ValidPass123!',
      };

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(invalidEmailData)
        .expect(422);

      // Assert
      expect(response.body).toHaveProperty('error');
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it('should return 422 for short password (less than 8 characters)', async () => {
      // Arrange
      const shortPasswordData = {
        email: 'test@example.com',
        password: 'short',
      };

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(shortPasswordData)
        .expect(422);

      // Assert
      expect(response.body).toHaveProperty('error');
      expect(prismaMock.user.create).not.toHaveBeenCalled();
    });

    it('should return 409 for duplicate email', async () => {
      // Arrange
      const userData = {
        email: 'duplicate@example.com',
        password: 'ValidPass123!',
      };
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'existing-user',
        email: userData.email,
        password: 'hashed',
        role: 'user',
      });

      // Act
      const response = await request(app)
        .post('/api/auth/register')
        .send(userData);

      // Assert
      expect(response.status).toBe(409);
      expect(response.body).toHaveProperty('error', 'Email already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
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
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password,
        })
        .expect(200);

      // Assert
      expect(response.body).toHaveProperty('token');
      expect(response.body.user).toMatchObject({
        id: 'user-1',
        email: 'loginuser@example.com',
        role: 'user',
      });
    });

    it('should return 401 for invalid password', async () => {
      // Arrange
      const hashed = await hashPassword('CorrectPass123!');
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'loginuser@example.com',
        password: hashed,
        role: 'user',
      });

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'loginuser@example.com',
          password: 'WrongPassword!',
        })
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('error', 'Invalid credentials');
    });

    it('should return 401 for unregistered email', async () => {
      // Arrange
      prismaMock.user.findUnique.mockResolvedValue(null);

      // Act
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unregistered@example.com',
          password: 'AnyPassword',
        })
        .expect(401);

      // Assert
      expect(response.body).toHaveProperty('error');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return user info when valid token provided', async () => {
      // Arrange
      const password = 'ValidPass123!';
      const hashed = await hashPassword(password);
      prismaMock.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'metest@example.com',
        password: hashed,
        role: 'user',
      });

      const loginResp = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'metest@example.com',
          password,
        })
        .expect(200);

      const token = loginResp.body.token as string;

      // Act
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      // Assert
      expect(response.body).toMatchObject({
        id: 'user-1',
        email: 'metest@example.com',
        role: 'user',
      });
    });

    it('should return 401 when no token provided', async () => {
      // Act
      const response = await request(app).get('/api/auth/me');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 401 when invalid token provided', async () => {
      // Act
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token-xyz');

      // Assert
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 401 when malformed auth header provided', async () => {
      // Act
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'NotABearerToken');

      // Assert
      expect(response.status).toBe(401);
    });
  });
});