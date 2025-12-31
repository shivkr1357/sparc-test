import { z } from 'zod';

export const createPropertySchema = z.object({
  address: z.object({
    street: z.string().min(1, 'Street is required'),
    city: z.string().min(1, 'City is required'),
    state: z.string().length(2, 'State must be 2 characters'),
    zipCode: z.string().min(5, 'Zip code is required'),
  }),
  nickname: z.string().optional(),
});

export const getPropertiesQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
  city: z.string().optional(),
  state: z.string().optional(),
});

