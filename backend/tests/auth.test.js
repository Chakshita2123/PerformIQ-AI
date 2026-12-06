const request = require('supertest');
const { connectTestDB, disconnectTestDB } = require('./setup');
const app = require('../server');
const User = require('../src/models/User');

describe('Auth API (/api/auth)', () => {
  const uniqueEmail = `jest_auth_${Date.now()}@performiq.test`;
  const password = 'TestPassword123!';

  beforeAll(async () => {
    await connectTestDB();
  });

  afterAll(async () => {
    await User.deleteMany({ email: uniqueEmail });
    await disconnectTestDB();
  });

  test('POST /api/auth/register creates a teacher account and returns a JWT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jest Test Teacher',
        email: uniqueEmail,
        password,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(uniqueEmail);
    expect(res.body.data.user.role).toBe('teacher');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  test('POST /api/auth/login succeeds with valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: uniqueEmail,
        password,
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(uniqueEmail);
  });

  test('POST /api/auth/login returns 401 for wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: uniqueEmail,
        password: 'WrongPassword999!',
      });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid email or password');
  });
});
