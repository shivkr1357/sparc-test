import mongoose from "mongoose";
import dotenv from "dotenv";
import { Property } from "../models/Property";
import { Unit } from "../models/Unit";
import { TenantProfile } from "../models/TenantProfile";
import {
  OwnershipCreditTransaction,
  CreditTransactionType,
} from "../models/OwnershipCreditTransaction";
import { ValuationSnapshot } from "../models/ValuationSnapshot";
import { User } from "../models/User";

dotenv.config();

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/sparctheworld";

interface SeedData {
  properties: any[];
  units: any[];
  tenants: any[];
  transactions: any[];
  valuations: any[];
}

async function seedDatabase(): Promise<void> {
  try {
    // Connect to database
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB");

    // Clear existing data
    console.log("Clearing existing data...");
    await Property.deleteMany({});
    await Unit.deleteMany({});
    await TenantProfile.deleteMany({});
    await OwnershipCreditTransaction.deleteMany({});
    await ValuationSnapshot.deleteMany({});
    await User.deleteMany({});
    console.log("Existing data cleared");

    const seedData: SeedData = {
      properties: [],
      units: [],
      tenants: [],
      transactions: [],
      valuations: [],
    };

    // Create users for authentication
    console.log("Creating users...");

    // Organization 1 users
    const user1 = await User.create({
      email: "john.doe@example.com",
      password: "password123", // Will be hashed automatically
      name: "John Doe",
      orgId: "org-001",
      role: "tenant",
      userId: "user-tenant-001",
    });

    const user2 = await User.create({
      email: "jane.smith@example.com",
      password: "password123",
      name: "Jane Smith",
      orgId: "org-001",
      role: "tenant",
      userId: "user-tenant-002",
    });

    const user3 = await User.create({
      email: "bob.johnson@example.com",
      password: "password123",
      name: "Bob Johnson",
      orgId: "org-001",
      role: "tenant",
      userId: "user-tenant-003",
    });

    const landlord1 = await User.create({
      email: "landlord@org1.com",
      password: "password123",
      name: "Property Manager",
      orgId: "org-001",
      role: "landlord",
      userId: "landlord-001",
    });

    // Organization 2 users
    const user4 = await User.create({
      email: "alice.williams@example.com",
      password: "password123",
      name: "Alice Williams",
      orgId: "org-002",
      role: "tenant",
      userId: "user-tenant-004",
    });

    const landlord2 = await User.create({
      email: "landlord@org2.com",
      password: "password123",
      name: "Property Manager 2",
      orgId: "org-002",
      role: "landlord",
      userId: "landlord-002",
    });

    console.log("Users created successfully");

    // Create organizations
    const org1 = "org-001";
    const org2 = "org-002";

    // Seed Organization 1
    console.log("Seeding Organization 1...");

    // Properties for org1
    const property1 = await Property.create({
      address: {
        street: "123 Main Street",
        city: "New York",
        state: "NY",
        zipCode: "10001",
      },
      orgId: org1,
      nickname: "Downtown Apartment Complex",
    });
    seedData.properties.push(property1);

    const property2 = await Property.create({
      address: {
        street: "456 Oak Avenue",
        city: "New York",
        state: "NY",
        zipCode: "10002",
      },
      orgId: org1,
      nickname: "Oak Gardens",
    });
    seedData.properties.push(property2);

    // Units for property1
    const unit1 = await Unit.create({
      propertyId: property1._id,
      unitNumber: "101",
      rent: 2500,
      orgId: org1,
    });
    seedData.units.push(unit1);

    const unit2 = await Unit.create({
      propertyId: property1._id,
      unitNumber: "102",
      rent: 2800,
      orgId: org1,
    });
    seedData.units.push(unit2);

    const unit3 = await Unit.create({
      propertyId: property1._id,
      unitNumber: "201",
      rent: 3000,
      orgId: org1,
    });
    seedData.units.push(unit3);

    // Units for property2
    const unit4 = await Unit.create({
      propertyId: property2._id,
      unitNumber: "A1",
      rent: 2200,
      orgId: org1,
    });
    seedData.units.push(unit4);

    const unit5 = await Unit.create({
      propertyId: property2._id,
      unitNumber: "B2",
      rent: 2400,
      orgId: org1,
    });
    seedData.units.push(unit5);

    // Tenants for org1
    const tenant1 = await TenantProfile.create({
      unitId: unit1._id,
      orgId: org1,
      name: "John Doe",
      email: "john.doe@example.com",
      userId: "user-tenant-001",
    });
    seedData.tenants.push(tenant1);

    const tenant2 = await TenantProfile.create({
      unitId: unit2._id,
      orgId: org1,
      name: "Jane Smith",
      email: "jane.smith@example.com",
      userId: "user-tenant-002",
    });
    seedData.tenants.push(tenant2);

    const tenant3 = await TenantProfile.create({
      unitId: unit3._id,
      orgId: org1,
      name: "Bob Johnson",
      email: "bob.johnson@example.com",
      userId: "user-tenant-003",
    });
    seedData.tenants.push(tenant3);

    // Credit transactions for tenant1
    const txn1 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant1._id,
      unitId: unit1._id,
      type: CreditTransactionType.EARN,
      amount: 100,
      memo: "Welcome bonus",
    });
    seedData.transactions.push(txn1);

    const txn2 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant1._id,
      unitId: unit1._id,
      type: CreditTransactionType.EARN,
      amount: 50,
      memo: "Referral bonus",
    });
    seedData.transactions.push(txn2);

    const txn3 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant1._id,
      unitId: unit1._id,
      type: CreditTransactionType.REDEEM,
      amount: 75,
      memo: "Redeemed for maintenance",
    });
    seedData.transactions.push(txn3);

    // Credit transactions for tenant2
    const txn4 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant2._id,
      unitId: unit2._id,
      type: CreditTransactionType.EARN,
      amount: 200,
      memo: "Monthly reward",
    });
    seedData.transactions.push(txn4);

    const txn5 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant2._id,
      unitId: unit2._id,
      type: CreditTransactionType.EARN,
      amount: 150,
      memo: "Loyalty bonus",
    });
    seedData.transactions.push(txn5);

    // Credit transactions for tenant3
    const txn6 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant3._id,
      unitId: unit3._id,
      type: CreditTransactionType.EARN,
      amount: 300,
      memo: "Annual bonus",
    });
    seedData.transactions.push(txn6);

    const txn7 = await OwnershipCreditTransaction.create({
      orgId: org1,
      tenantId: tenant3._id,
      unitId: unit3._id,
      type: CreditTransactionType.ADJUST,
      amount: -50,
      memo: "Correction for overpayment",
    });
    seedData.transactions.push(txn7);

    // Valuation snapshots
    const valuation1 = await ValuationSnapshot.create({
      propertyId: property1._id,
      orgId: org1,
      valuation: 1250000,
      currency: "USD",
      snapshotDate: new Date(),
      metadata: {
        source: "seeder",
        method: "automated",
      },
    });
    seedData.valuations.push(valuation1);

    const valuation2 = await ValuationSnapshot.create({
      propertyId: property2._id,
      orgId: org1,
      valuation: 980000,
      currency: "USD",
      snapshotDate: new Date(),
      metadata: {
        source: "seeder",
        method: "automated",
      },
    });
    seedData.valuations.push(valuation2);

    // Seed Organization 2
    console.log("Seeding Organization 2...");

    const property3 = await Property.create({
      address: {
        street: "789 Pine Street",
        city: "Los Angeles",
        state: "CA",
        zipCode: "90001",
      },
      orgId: org2,
      nickname: "Pine Heights",
    });
    seedData.properties.push(property3);

    const unit6 = await Unit.create({
      propertyId: property3._id,
      unitNumber: "301",
      rent: 3500,
      orgId: org2,
    });
    seedData.units.push(unit6);

    const tenant4 = await TenantProfile.create({
      unitId: unit6._id,
      orgId: org2,
      name: "Alice Williams",
      email: "alice.williams@example.com",
      userId: "user-tenant-004",
    });
    seedData.tenants.push(tenant4);

    const txn8 = await OwnershipCreditTransaction.create({
      orgId: org2,
      tenantId: tenant4._id,
      unitId: unit6._id,
      type: CreditTransactionType.EARN,
      amount: 500,
      memo: "Premium member bonus",
    });
    seedData.transactions.push(txn8);

    const valuation3 = await ValuationSnapshot.create({
      propertyId: property3._id,
      orgId: org2,
      valuation: 2100000,
      currency: "USD",
      snapshotDate: new Date(),
      metadata: {
        source: "seeder",
        method: "automated",
      },
    });
    seedData.valuations.push(valuation3);

    // Summary
    console.log("\n✅ Seeding completed successfully!");
    console.log("\n📊 Summary:");
    console.log(`   Properties: ${seedData.properties.length}`);
    console.log(`   Units: ${seedData.units.length}`);
    console.log(`   Tenants: ${seedData.tenants.length}`);
    console.log(`   Credit Transactions: ${seedData.transactions.length}`);
    console.log(`   Valuation Snapshots: ${seedData.valuations.length}`);

    console.log("\n👥 Test Users (for login/signup):");
    console.log("   Organization 1 (org-001):");
    console.log(
      "     - Tenant 1: email=john.doe@example.com, password=password123"
    );
    console.log(
      "     - Tenant 2: email=jane.smith@example.com, password=password123"
    );
    console.log(
      "     - Tenant 3: email=bob.johnson@example.com, password=password123"
    );
    console.log(
      "     - Landlord: email=landlord@org1.com, password=password123"
    );
    console.log("   Organization 2 (org-002):");
    console.log(
      "     - Tenant 4: email=alice.williams@example.com, password=password123"
    );
    console.log(
      "     - Landlord: email=landlord@org2.com, password=password123"
    );
    console.log("\n📋 Header-based Auth (for testing):");
    console.log("   Organization 1 (org-001):");
    console.log(
      "     - Landlord/Admin: Set headers x-user-id=landlord-001, x-org-id=org-001, x-role=landlord"
    );
    console.log(
      "     - Tenant 1: x-user-id=user-tenant-001, x-org-id=org-001, x-role=tenant"
    );
    console.log(
      "     - Tenant 2: x-user-id=user-tenant-002, x-org-id=org-001, x-role=tenant"
    );
    console.log(
      "     - Tenant 3: x-user-id=user-tenant-003, x-org-id=org-001, x-role=tenant"
    );
    console.log("   Organization 2 (org-002):");
    console.log(
      "     - Landlord/Admin: Set headers x-user-id=landlord-002, x-org-id=org-002, x-role=landlord"
    );
    console.log(
      "     - Tenant 4: x-user-id=user-tenant-004, x-org-id=org-002, x-role=tenant"
    );

    console.log("\n💳 Credit Balances:");
    const balances = await calculateBalances(seedData.tenants, org1, org2);
    balances.forEach((balance) => {
      console.log(
        `   ${balance.tenantName}: ${balance.balance} credits (${balance.orgId})`
      );
    });

    await mongoose.connection.close();
    console.log("\n✅ Database connection closed");
  } catch (error) {
    console.error("❌ Error seeding database:", error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

async function calculateBalances(
  tenants: any[],
  org1: string,
  org2: string
): Promise<Array<{ tenantName: string; balance: number; orgId: string }>> {
  const balances: Array<{
    tenantName: string;
    balance: number;
    orgId: string;
  }> = [];

  for (const tenant of tenants) {
    const transactions = await OwnershipCreditTransaction.find({
      tenantId: tenant._id,
      orgId: tenant.orgId,
    });

    const balance = transactions.reduce((bal, txn) => {
      if (
        txn.type === CreditTransactionType.EARN ||
        txn.type === CreditTransactionType.ADJUST
      ) {
        return bal + txn.amount;
      } else if (txn.type === CreditTransactionType.REDEEM) {
        return bal - txn.amount;
      }
      return bal;
    }, 0);

    balances.push({
      tenantName: tenant.name,
      balance,
      orgId: tenant.orgId,
    });
  }

  return balances;
}

// Run seeder
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log("\n✨ Seeder finished");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Fatal error:", error);
      process.exit(1);
    });
}

export { seedDatabase };
