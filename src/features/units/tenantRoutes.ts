import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { TenantsController } from '../tenants/controller';

const router = Router();
const tenantsController = new TenantsController();

// All routes require authentication
router.use(authMiddleware);

// POST /units/:id/tenants - Create tenant (landlord/admin only)
router.post('/:id/tenants', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  tenantsController.createTenant(req, res, next)
);

export default router;
