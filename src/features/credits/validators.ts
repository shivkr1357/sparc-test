import { z } from 'zod';

export const earnCreditSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  memo: z.string().optional(),
});

export const redeemCreditSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  memo: z.string().optional(),
});

export const getLedgerQuerySchema = z.object({
  page: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z.string().optional().transform((val) => (val ? parseInt(val, 10) : 10)),
});

