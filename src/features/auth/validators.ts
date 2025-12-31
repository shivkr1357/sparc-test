import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required'),
  orgId: z.string().min(1, 'Organization ID is required'),
  role: z.enum(['tenant', 'landlord', 'admin'], {
    errorMap: () => ({ message: 'Role must be tenant, landlord, or admin' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

