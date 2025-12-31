import mongoose, { Schema, Document } from 'mongoose';

export interface IValuationSnapshot extends Document {
  propertyId: mongoose.Types.ObjectId;
  orgId: string;
  valuation: number;
  currency: string;
  snapshotDate: Date;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const ValuationSnapshotSchema = new Schema<IValuationSnapshot>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    orgId: { type: String, required: true, index: true },
    valuation: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD' },
    snapshotDate: { type: Date, default: Date.now },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
ValuationSnapshotSchema.index({ propertyId: 1, orgId: 1, snapshotDate: -1 });
ValuationSnapshotSchema.index({ orgId: 1, createdAt: -1 });

export const ValuationSnapshot = mongoose.model<IValuationSnapshot>(
  'ValuationSnapshot',
  ValuationSnapshotSchema
);

