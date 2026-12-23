import request from 'supertest';
import { describe, it, expect } from 'vitest';
import { app } from './app';

describe('app', () => {
  it('should return 404 JSON for unknown routes', async () => {
    // Act
    const response = await request(app).get('/no-such-route').expect(404);

    // Assert
    expect(response.body).toEqual({ error: 'Not Found' });
  });
});
