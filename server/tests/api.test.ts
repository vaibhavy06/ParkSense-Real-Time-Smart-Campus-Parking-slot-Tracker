import request from 'supertest';
import app from '../src/index';

describe('ParkSense API Tests', () => {
  it('should return 200 OK for the root API status route', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toEqual(200);
    expect(res.text).toContain('ParkSense API is running in real-time');
  });

  it('should return 400 for login without credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.statusCode).toEqual(400);
    expect(res.body.error).toEqual('Validation Error');
  });

  it('should return 401 for protected routes without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.statusCode).toEqual(401);
    expect(res.body.error).toEqual('Unauthorized: No token provided');
  });
});
