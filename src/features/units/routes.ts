import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { UnitsController } from './controller';

const router = Router({ mergeParams: true });
const unitsController = new UnitsController();

// All routes require authentication
router.use(authMiddleware);

// POST /properties/:id/units - Create unit (landlord/admin only)
router.post('/', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  unitsController.createUnit(req, res, next)
);

// GET /properties/:id/units - Get units for property (landlord/admin only)
router.get('/', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  unitsController.getUnits(req, res, next)
);

export default router;
