import mongoose, { Schema, Document } from 'mongoose';

export interface IUnit extends Document {
  propertyId: mongoose.Types.ObjectId;
  unitNumber: string;
  rent: number;
  orgId: string;
  createdAt: Date;
  updatedAt: Date;
}

const UnitSchema = new Schema<IUnit>(
  {
    propertyId: { type: Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
    unitNumber: { type: String, required: true },
    rent: { type: Number, required: true, min: 0 },
    orgId: { type: String, required: true, index: true },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient queries
UnitSchema.index({ propertyId: 1, orgId: 1 });

export const Unit = mongoose.model<IUnit>('Unit', UnitSchema);

