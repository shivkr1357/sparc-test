import request from 'supertest';
import express from 'express';
import { setupTestDB, teardownTestDB, clearDatabase } from './setup';
import { authMiddleware } from '../middleware/auth';
import { TenantProfile } from '../models/TenantProfile';
import { Unit } from '../models/Unit';
import { Property } from '../models/Property';
import {
  OwnershipCreditTransaction,
  CreditTransactionType,
} from '../models/OwnershipCreditTransaction';
import { UserRole } from '../types/auth';

describe('Redeem Rule', () => {
  let app: express.Application;
  let tenantId: string;
  let unitId: string;
  const orgId = 'org-1';
  const tenantUserId = 'tenant-user-1';

  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();

    // Create test data
    const property = await Property.create({
      address: { street: '123 Main St', city: 'New York', state: 'NY', zipCode: '10001' },
      orgId,
      nickname: 'Test Property',
    });

    const unit = await Unit.create({
      propertyId: property._id,
      unitNumber: '101',
      rent: 2000,
      orgId,
    });
    unitId = unit._id.toString();

    const tenant = await TenantProfile.create({
      unitId: unit._id,
      orgId,
      name: 'Test Tenant',
      email: 'tenant@test.com',
      userId: tenantUserId,
    });
    tenantId = tenant._id.toString();

    // Create some EARN transactions
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId: tenant._id,
      unitId: unit._id,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: 'Initial credit',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId: tenant._id,
      unitId: unit._id,
      type: CreditTransactionType.EARN,
      amount: 50,
      memo: 'Bonus credit',
    });

    app = express();
    app.use(express.json());
    app.use(authMiddleware);

    // Test redeem endpoint
    app.post('/tenants/:id/credits/redeem', async (req, res, next) => {
      try {
        const { id } = req.params;
        const { amount } = req.body;
        const userId = req.user!.userId;
        const orgId = req.user!.orgId;

        const tenant = await TenantProfile.findOne({ _id: id, orgId });
        if (!tenant) {
          return res.status(404).json({ error: 'Tenant not found' });
        }

        // Business rule: Tenant can only redeem for themselves
        if (req.user!.role === UserRole.TENANT && tenant.userId !== userId) {
          return res.status(403).json({ error: 'You can only redeem credits for your own account' });
        }

        // Calculate balance
        const transactions = await OwnershipCreditTransaction.find({ tenantId: id, orgId });
        const balance = transactions.reduce((bal, txn) => {
          if (txn.type === CreditTransactionType.EARN || txn.type === CreditTransactionType.ADJUST) {
            return bal + txn.amount;
          } else if (txn.type === CreditTransactionType.REDEEM) {
            return bal - txn.amount;
          }
          return bal;
        }, 0);

        // Business rule: Cannot redeem more than balance
        if (amount > balance) {
          return res.status(400).json({
            error: 'Insufficient balance',
            message: `Available: ${balance}, Requested: ${amount}`,
          });
        }

        // Create redeem transaction
        const transaction = await OwnershipCreditTransaction.create({
          orgId,
          tenantId: id,
          unitId: tenant.unitId,
          type: CreditTransactionType.REDEEM,
          amount,
          memo: req.body.memo,
        });

        res.status(201).json({ data: transaction });
      } catch (error) {
        next(error);
      }
    });
  });

  it('should allow redemption when balance is sufficient', async () => {
    const response = await request(app)
      .post(`/tenants/${tenantId}/credits/redeem`)
      .set('x-user-id', tenantUserId)
      .set('x-org-id', orgId)
      .set('x-role', UserRole.TENANT)
      .send({ amount: 75 });

    expect(response.status).toBe(201);
    expect(response.body.data.type).toBe(CreditTransactionType.REDEEM);
    expect(response.body.data.amount).toBe(75);
  });

  it('should reject redemption when amount exceeds balance', async () => {
    const response = await request(app)
      .post(`/tenants/${tenantId}/credits/redeem`)
      .set('x-user-id', tenantUserId)
      .set('x-org-id', orgId)
      .set('x-role', UserRole.TENANT)
      .send({ amount: 200 }); // Balance is only 150

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Insufficient balance');
    expect(response.body.message).toContain('Available: 150');
  });

  it('should allow exact balance redemption', async () => {
    const response = await request(app)
      .post(`/tenants/${tenantId}/credits/redeem`)
      .set('x-user-id', tenantUserId)
      .set('x-org-id', orgId)
      .set('x-role', UserRole.TENANT)
      .send({ amount: 150 }); // Exact balance

    expect(response.status).toBe(201);
    expect(response.body.data.amount).toBe(150);
  });

  it('should prevent tenant from redeeming for another tenant', async () => {
    // Create another tenant
    const otherTenant = await TenantProfile.create({
      unitId,
      orgId,
      name: 'Other Tenant',
      email: 'other@test.com',
      userId: 'other-user',
    });

    const response = await request(app)
      .post(`/tenants/${otherTenant._id}/credits/redeem`)
      .set('x-user-id', tenantUserId) // Different user
      .set('x-org-id', orgId)
      .set('x-role', UserRole.TENANT)
      .send({ amount: 10 });

    expect(response.status).toBe(403);
    expect(response.body.error).toBe('You can only redeem credits for your own account');
  });
});

