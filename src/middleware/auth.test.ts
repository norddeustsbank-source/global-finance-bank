/**
 * Unit tests for auth middleware.
 *
 * Covers jwtVerify/authenticate and authorize role guard.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

const jwtMock = vi.hoisted(() => ({
  verify: vi.fn(),
  sign: vi.fn(),
}));

vi.mock('jsonwebtoken', () => ({
  default: jwtMock,
  ...jwtMock,
}));

import { jwtVerify, authenticate, authorize } from './auth';

function createRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('auth middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = 'test-secret';
  });

  describe('jwtVerify / authenticate', () => {
    it('should attach user and call next when token is valid', () => {
      // Arrange
      const req: any = { headers: { authorization: 'Bearer valid-token' } };
      const res = createRes();
      const next = vi.fn();
      jwtMock.verify.mockReturnValue({ id: 'user-1', email: 'a@b.com', role: 'user' });

      // Act
      jwtVerify(req, res, next);

      // Assert
      expect(jwtMock.verify).toHaveBeenCalledWith('valid-token', 'test-secret');
      expect(req.user).toEqual({ id: 'user-1', email: 'a@b.com', role: 'user' });
      expect(next).toHaveBeenCalledOnce();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header is missing', () => {
      // Arrange
      const req: any = { headers: {} };
      const res = createRes();
      const next = vi.fn();

      // Act
      jwtVerify(req, res, next);

      // Assert
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Authorization header missing or invalid' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when token is invalid', () => {
      // Arrange
      const req: any = { headers: { authorization: 'Bearer bad-token' } };
      const res = createRes();
      const next = vi.fn();
      jwtMock.verify.mockImplementation(() => {
        throw new Error('invalid');
      });

      // Act
      jwtVerify(req, res, next);

      // Assert
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Invalid or expired token' });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when authorization header is malformed', () => {
      // Arrange
      const req: any = { headers: { authorization: 'NotABearerToken' } };
      const res = createRes();
      const next = vi.fn();

      // Act
      jwtVerify(req, res, next);

      // Assert
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('should expose authenticate as an alias of jwtVerify', () => {
      // Assert
      expect(authenticate).toBe(jwtVerify);
    });
  });

  describe('authorize', () => {
    it('should call next when user role is allowed', () => {
      // Arrange
      const req: any = { user: { id: 'user-1', email: 'a@b.com', role: 'admin' } };
      const res = createRes();
      const next = vi.fn();
      const middleware = authorize('user', 'admin');

      // Act
      middleware(req, res, next);

      // Assert
      expect(next).toHaveBeenCalledOnce();
      expect(res.status).not.toHaveBeenCalled();
    });

    it('should return 403 when user role is denied', () => {
      // Arrange
      const req: any = { user: { id: 'user-1', email: 'a@b.com', role: 'user' } };
      const res = createRes();
      const next = vi.fn();
      const middleware = authorize('admin');

      // Act
      middleware(req, res, next);

      // Assert
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: "Forbidden - role 'user' is not authorized for this endpoint",
      });
      expect(next).not.toHaveBeenCalled();
    });

    it('should return 401 when no user is attached', () => {
      // Arrange
      const req: any = {};
      const res = createRes();
      const next = vi.fn();
      const middleware = authorize('user');

      // Act
      middleware(req, res, next);

      // Assert
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized - no user attached' });
      expect(next).not.toHaveBeenCalled();
    });
  });
});
