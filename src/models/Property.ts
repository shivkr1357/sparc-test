import mongoose, { Schema, Document } from 'mongoose';

export interface IProperty extends Document {
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
  orgId: string;
  nickname?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PropertySchema = new Schema<IProperty>(
  {
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
    },
    orgId: { type: String, required: true, index: true },
    nickname: { type: String },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient querying
PropertySchema.index({ orgId: 1, 'address.city': 1 });
PropertySchema.index({ orgId: 1, 'address.state': 1 });

export const Property = mongoose.model<IProperty>('Property', PropertySchema);

