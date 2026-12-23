import request from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import app from './index';

describe('Global Finance Bank API Health Checks', () => {
  let server: any;

  beforeAll((done) => {
    server = app.listen(3001, done);
  });

  afterAll((done) => {
    server.close(done);
  });

  it('should return health status ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
    expect(response.body.service).toBe('global-finance-bank-api');
  });

  it('should return root endpoint info', async () => {
    const response = await request(app).get('/');
    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Global Finance Bank API');
  });
});