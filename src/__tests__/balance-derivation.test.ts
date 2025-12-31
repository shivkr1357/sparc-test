import { setupTestDB, teardownTestDB, clearDatabase } from './setup';
import { TenantProfile } from '../models/TenantProfile';
import { Unit } from '../models/Unit';
import { Property } from '../models/Property';
import {
  OwnershipCreditTransaction,
  CreditTransactionType,
} from '../models/OwnershipCreditTransaction';

describe('Balance Derivation', () => {
  let tenantId: string;
  let unitId: string;
  const orgId = 'org-1';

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
      userId: 'tenant-user-1',
    });
    tenantId = tenant._id.toString();
  });

  const calculateBalance = async (tenantId: string, orgId: string): Promise<number> => {
    const transactions = await OwnershipCreditTransaction.find({
      tenantId,
      orgId,
    });

    return transactions.reduce((balance, txn) => {
      if (txn.type === CreditTransactionType.EARN || txn.type === CreditTransactionType.ADJUST) {
        return balance + txn.amount;
      } else if (txn.type === CreditTransactionType.REDEEM) {
        return balance - txn.amount;
      }
      return balance;
    }, 0);
  };

  it('should calculate balance as 0 when no transactions exist', async () => {
    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(0);
  });

  it('should correctly calculate balance with EARN transactions', async () => {
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: 'Earn 1',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 50,
      memo: 'Earn 2',
    });

    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(150);
  });

  it('should correctly calculate balance with EARN and REDEEM transactions', async () => {
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 200,
      memo: 'Earn',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.REDEEM,
      amount: 75,
      memo: 'Redeem',
    });

    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(125);
  });

  it('should correctly calculate balance with ADJUST transactions', async () => {
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: 'Initial',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.ADJUST,
      amount: 25,
      memo: 'Adjustment',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.REDEEM,
      amount: 50,
      memo: 'Redeem',
    });

    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(75); // 100 + 25 - 50
  });

  it('should handle negative adjustments correctly', async () => {
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: 'Initial',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.ADJUST,
      amount: -20, // Negative adjustment
      memo: 'Correction',
    });

    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(80); // 100 - 20
  });

  it('should calculate balance correctly with complex transaction history', async () => {
    // Create a series of transactions
    const transactions = [
      { type: CreditTransactionType.EARN, amount: 100 },
      { type: CreditTransactionType.EARN, amount: 50 },
      { type: CreditTransactionType.REDEEM, amount: 30 },
      { type: CreditTransactionType.EARN, amount: 25 },
      { type: CreditTransactionType.ADJUST, amount: 10 },
      { type: CreditTransactionType.REDEEM, amount: 40 },
    ];

    for (const txn of transactions) {
      await OwnershipCreditTransaction.create({
        orgId,
        tenantId,
        unitId,
        type: txn.type,
        amount: txn.amount,
        memo: `Transaction ${txn.type}`,
      });
    }

    const balance = await calculateBalance(tenantId, orgId);
    // Expected: 100 + 50 - 30 + 25 + 10 - 40 = 115
    expect(balance).toBe(115);
  });

  it('should only include transactions for the correct tenant and org', async () => {
    // Create another tenant in same org
    const otherTenant = await TenantProfile.create({
      unitId,
      orgId,
      name: 'Other Tenant',
      email: 'other@test.com',
      userId: 'other-user',
    });

    // Create transactions for both tenants
    await OwnershipCreditTransaction.create({
      orgId,
      tenantId,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: 'Tenant 1',
    });

    await OwnershipCreditTransaction.create({
      orgId,
      tenantId: otherTenant._id,
      unitId,
      type: CreditTransactionType.EARN,
      amount: 200,
      memo: 'Tenant 2',
    });

    const balance = await calculateBalance(tenantId, orgId);
    expect(balance).toBe(100); // Should only include tenant 1's transactions
  });
});

