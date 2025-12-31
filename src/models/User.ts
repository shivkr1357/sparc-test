import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  orgId: string;
  role: 'tenant' | 'landlord' | 'admin';
  userId: string; // Unique user identifier
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    password: { type: String, required: true, select: false }, // Don't return password by default
    name: { type: String, required: true },
    orgId: { type: String, required: true, index: true },
    role: {
      type: String,
      enum: ['tenant', 'landlord', 'admin'],
      required: true,
      index: true,
    },
    userId: { type: String, required: true, unique: true, index: true },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Indexes
UserSchema.index({ email: 1, orgId: 1 });
UserSchema.index({ userId: 1, orgId: 1 });

export const User = mongoose.model<IUser>('User', UserSchema);

