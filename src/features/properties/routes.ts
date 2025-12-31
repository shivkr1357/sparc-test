import { Router } from 'express';
import { authMiddleware, requireRole } from '../../middleware/auth';
import { UserRole } from '../../types/auth';
import { PropertiesController } from './controller';

const router = Router();
const propertiesController = new PropertiesController();

// All routes require authentication
router.use(authMiddleware);

// POST /properties - Create property (landlord/admin only)
router.post('/', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  propertiesController.createProperty(req, res, next)
);

// GET /properties - List properties with pagination and filters (landlord/admin only)
router.get('/', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  propertiesController.getProperties(req, res, next)
);

// GET /properties/:id - Get property by ID (scoped to org)
router.get('/:id', requireRole(UserRole.LANDLORD, UserRole.ADMIN), (req, res, next) =>
  propertiesController.getPropertyById(req, res, next)
);

export default router;
