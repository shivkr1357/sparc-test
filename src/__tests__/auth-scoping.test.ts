import request from 'supertest';
import express from 'express';
import { setupTestDB, teardownTestDB, clearDatabase } from './setup';
import { authMiddleware } from '../middleware/auth';
import { Property } from '../models/Property';
import { UserRole } from '../types/auth';

describe('Auth Scoping', () => {
  let app: express.Application;

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    app = express();
    app.use(express.json());
    app.use(authMiddleware);

    // Test endpoint that returns properties scoped to org
    app.get('/properties', async (req, res) => {
      const orgId = req.user!.orgId;
      const properties = await Property.find({ orgId });
      res.json({ data: properties });
    });
  });

  it('should only return properties for the authenticated user\'s org', async () => {
    // Create properties for different orgs
    await Property.create({
      address: { street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001' },
      orgId: 'org-1',
      nickname: 'Property 1',
    });

    await Property.create({
      address: { street: '456 Oak Ave', city: 'Los Angeles', state: 'CA', zipCode: '90001' },
      orgId: 'org-2',
      nickname: 'Property 2',
    });

    // Request with org-1 headers
    const response = await request(app)
      .get('/properties')
      .set('x-user-id', 'user-1')
      .set('x-org-id', 'org-1')
      .set('x-role', UserRole.LANDLORD);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].orgId).toBe('org-1');
    expect(response.body.data[0].nickname).toBe('Property 1');
  });

  it('should reject requests without required auth headers', async () => {
    const response = await request(app).get('/properties');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Unauthorized');
  });

  it('should reject requests with invalid role', async () => {
    const response = await request(app)
      .get('/properties')
      .set('x-user-id', 'user-1')
      .set('x-org-id', 'org-1')
      .set('x-role', 'invalid-role');

    expect(response.status).toBe(401);
    expect(response.body.error).toBe('Unauthorized');
  });
});

