import { z } from 'zod';

export const createUnitSchema = z.object({
  unitNumber: z.string().min(1, 'Unit number is required'),
  rent: z.number().positive('Rent must be positive'),
});

