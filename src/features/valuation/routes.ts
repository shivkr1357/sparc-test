import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { ValuationController } from './controller';

const router = Router();
const valuationController = new ValuationController();

// All routes require authentication
router.use(authMiddleware);

// POST /properties/:id/valuation/snapshot - Enqueue valuation snapshot job (landlord/admin only)
router.post(
  '/properties/:id/valuation/snapshot',
  requireRole(UserRole.LANDLORD, UserRole.ADMIN),
  (req, res, next) => valuationController.createValuationSnapshot(req, res, next)
);

export default router;
