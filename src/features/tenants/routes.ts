import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { TenantsController } from './controller';

const router = Router();
const tenantsController = new TenantsController();

// All routes require authentication
router.use(authMiddleware);

// GET /tenants/me - Get own tenant profile (tenant only)
router.get('/me', requireRole(UserRole.TENANT), (req, res, next) =>
  tenantsController.getMyTenantProfile(req, res, next)
);

export default router;
