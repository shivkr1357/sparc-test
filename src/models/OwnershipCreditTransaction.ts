import mongoose, { Schema, Document } from 'mongoose';

export enum CreditTransactionType {
  EARN = 'EARN',
  ADJUST = 'ADJUST',
  REDEEM = 'REDEEM',
}

export interface IOwnershipCreditTransaction extends Document {
  orgId: string;
  tenantId: mongoose.Types.ObjectId;
  unitId: mongoose.Types.ObjectId;
  type: CreditTransactionType;
  amount: number;
  memo?: string;
  createdAt: Date;
}

const OwnershipCreditTransactionSchema = new Schema<IOwnershipCreditTransaction>(
  {
    orgId: { type: String, required: true, index: true },
    tenantId: { type: Schema.Types.ObjectId, ref: 'TenantProfile', required: true, index: true },
    unitId: { type: Schema.Types.ObjectId, ref: 'Unit', required: true },
    type: {
      type: String,
      enum: Object.values(CreditTransactionType),
      required: true,
      index: true,
    },
    amount: { type: Number, required: true },
    memo: { type: String },
  },
  {
    timestamps: { createdAt: true, updatedAt: false }, // Append-only, no updates
  }
);

// Compound indexes for efficient queries
OwnershipCreditTransactionSchema.index({ tenantId: 1, orgId: 1, createdAt: -1 });
OwnershipCreditTransactionSchema.index({ orgId: 1, tenantId: 1, type: 1 });

export const OwnershipCreditTransaction = mongoose.model<IOwnershipCreditTransaction>(
  'OwnershipCreditTransaction',
  OwnershipCreditTransactionSchema
);

