import mongoose, { Schema, Document } from 'mongoose';

export interface ITenantProfile extends Document {
  unitId: mongoose.Types.ObjectId;
  orgId: string;
  name: string;
  email: string;
  userId: string; // Links to the authenticated user
  createdAt: Date;
  updatedAt: Date;
}

const TenantProfileSchema = new Schema<ITenantProfile>(
  {
    unitId: { type: Schema.Types.ObjectId, ref: 'Unit', required: true, index: true },
    orgId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
TenantProfileSchema.index({ orgId: 1, userId: 1 });
TenantProfileSchema.index({ unitId: 1, orgId: 1 });

export const TenantProfile = mongoose.model<ITenantProfile>('TenantProfile', TenantProfileSchema);

