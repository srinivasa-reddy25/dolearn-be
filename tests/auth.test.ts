import request from 'supertest';
import { createApp } from '../src/app';
import { User } from '../src/db/models/User';

const app = createApp();

describe('Email/Password Authentication', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'Test123456',
    name: 'Test User',
    timezone: 'America/New_York',
  };

  beforeEach(async () => {
    // Clean up test users before each test
    await User.deleteMany({});
  });

  describe('POST /api/v1/auth/register', () => {
    it('should register a new user with email/password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(testUser)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(testUser.email);
      expect(response.body.data.user.name).toBe(testUser.name);
      expect(response.body.data.user.timezone).toBe(testUser.timezone);
      expect(response.body.data.user).toHaveProperty('preferences');
      expect(response.body.data.user).toHaveProperty('stats');
      expect(response.body.data.user).not.toHaveProperty('password');

      // Verify JWT token format
      expect(response.body.data.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    });

    it('should not register user with existing email', async () => {
      // First registration
      await request(app).post('/api/v1/auth/register').send(testUser);

      // Second registration with same email
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(testUser)
        .expect(409);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });

    it('should validate email format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({ ...testUser, email: 'invalid-email' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toBeDefined();
    });

    it('should validate password strength', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({ ...testUser, password: 'weak' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.errors).toBeDefined();
    });

    it('should hash password before storing', async () => {
      await request(app).post('/api/v1/auth/register').send(testUser).expect(201);

      const user = await User.findOne({ email: testUser.email }).select('+password');
      expect(user).toBeDefined();
      expect(user?.password).toBeDefined();
      expect(user?.password).not.toBe(testUser.password);
      expect(user?.password).toMatch(/^\$2[ayb]\$.{56}$/); // bcrypt hash format
    });

    it('should rate limit registration attempts', async () => {
      // Make 6 sequential requests (limit is 5 per IP per 15min)
      const responses = [];
      for (let i = 0; i < 6; i++) {
        const response = await request(app)
          .post('/api/v1/auth/register')
          .send({ ...testUser, email: `ratelimit${i}@example.com` });
        responses.push(response);
      }

      const lastResponse = responses[responses.length - 1];
      expect(lastResponse.status).toBe(429);
      expect(lastResponse.text || lastResponse.body).toBeDefined();
    }, 10000);
  });

  describe('POST /api/v1/auth/login', () => {
    const loginTestUser = {
      email: 'login@example.com',
      password: 'Login123456',
      name: 'Login Test User',
    };

    beforeEach(async () => {
      // Register user before login tests
      await User.deleteMany({});
      await request(app).post('/api/v1/auth/register').send(loginTestUser);
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: loginTestUser.email, password: loginTestUser.password })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('token');
      expect(response.body.data).toHaveProperty('user');
      expect(response.body.data.user.email).toBe(loginTestUser.email);
      expect(response.body.data.user).toHaveProperty('preferences');
      expect(response.body.data.user).toHaveProperty('stats');
      expect(response.body.data.user).not.toHaveProperty('password');
    });

    it('should not login with invalid password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: loginTestUser.email, password: 'wrongpassword' })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });

    it('should not login with non-existent email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'nonexistent@example.com', password: loginTestUser.password })
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should update lastLoginAt on successful login', async () => {
      const beforeLogin = new Date();

      await request(app)
        .post('/api/v1/auth/login')
        .send({ email: loginTestUser.email, password: loginTestUser.password })
        .expect(200);

      const user = await User.findOne({ email: loginTestUser.email });
      expect(user?.lastLoginAt).toBeDefined();
      expect(user?.lastLoginAt!.getTime()).toBeGreaterThanOrEqual(beforeLogin.getTime());
    });
  });

  describe('GET /api/v1/auth/me', () => {
    let authToken: string;
    const meTestUser = {
      email: 'me@example.com',
      password: 'Me123456',
      name: 'Me Test User',
    };

    beforeEach(async () => {
      // Register and get token
      await User.deleteMany({});
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(meTestUser);
      authToken = registerResponse.body.data?.token || '';
    });

    it('should return current user profile with valid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(meTestUser.email);
      expect(response.body.data.user.name).toBe(meTestUser.name);

      // Verify preferences structure
      expect(response.body.data.user.preferences).toBeDefined();
      expect(response.body.data.user.preferences).toHaveProperty('language');
      expect(response.body.data.user.preferences).toHaveProperty('learningStyle');
      expect(response.body.data.user.preferences).toHaveProperty('dailyGoalMinutes');

      // Verify stats structure
      expect(response.body.data.user.stats).toBeDefined();
      expect(response.body.data.user.stats).toHaveProperty('streakDays');
      expect(response.body.data.user.stats).toHaveProperty('totalStudyMinutes');
      expect(response.body.data.user.stats).toHaveProperty('completedPlans');
      expect(response.body.data.user.stats.streakDays).toBe(0);
      expect(response.body.data.user.stats.totalStudyMinutes).toBe(0);
      expect(response.body.data.user.stats.completedPlans).toBe(0);

      // Ensure password is not returned
      expect(response.body.data.user).not.toHaveProperty('password');
    });

    it('should return 401 without token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });

    it('should return 401 with malformed Authorization header', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'InvalidFormat token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('JWT Token Verification', () => {
    const jwtTestUser = {
      email: 'jwt@example.com',
      password: 'Jwt123456',
      name: 'JWT Test User',
    };

    beforeEach(async () => {
      await User.deleteMany({});
    });

    it('should verify valid JWT token', async () => {
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(jwtTestUser);

      const token = registerResponse.body.data?.token;
      expect(token).toBeDefined();

      // Use token to access protected route
      const meResponse = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(meResponse.body.data.user.email).toBe(jwtTestUser.email);
    });

    it('should include correct user ID in token', async () => {
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(jwtTestUser);

      const token = registerResponse.body.data?.token;
      const userId = registerResponse.body.data?.user.id;

      expect(token).toBeDefined();
      expect(userId).toBeDefined();

      const meResponse = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(meResponse.body.data.user.id).toBe(userId);
    });
  });

  describe('Password Security', () => {
    const secTestUser = {
      email: 'security@example.com',
      password: 'Secure123456',
      name: 'Security Test User',
    };

    beforeEach(async () => {
      await User.deleteMany({});
    });

    it('should never return password in any response', async () => {
      const registerResponse = await request(app)
        .post('/api/v1/auth/register')
        .send(secTestUser);

      expect(registerResponse.body.data?.user).toBeDefined();
      expect(registerResponse.body.data?.user).not.toHaveProperty('password');

      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: secTestUser.email, password: secTestUser.password });

      expect(loginResponse.body.data?.user).not.toHaveProperty('password');

      const meResponse = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${registerResponse.body.data?.token}`);

      expect(meResponse.body.data?.user).not.toHaveProperty('password');
    });
  });
});
