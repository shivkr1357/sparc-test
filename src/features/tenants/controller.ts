import { Request, Response, NextFunction } from 'express';
import { TenantProfile } from '../../models/TenantProfile';
import { Unit } from '../../models/Unit';
import { AppError } from '../../middleware/errorHandler';
import { createTenantSchema } from './validators';

export class TenantsController {
  async createTenant(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: unitId } = req.params;
      const validated = createTenantSchema.parse(req.body);
      const orgId = req.user!.orgId;

      // Verify unit exists and belongs to org
      const unit = await Unit.findOne({ _id: unitId, orgId });
      if (!unit) {
        throw new AppError('Unit not found', 404);
      }

      // Check if tenant already exists for this userId
      const existingTenant = await TenantProfile.findOne({ userId: validated.userId });
      if (existingTenant) {
        throw new AppError('Tenant profile already exists for this user', 409);
      }

      const tenant = new TenantProfile({
        ...validated,
        unitId,
        orgId,
      });

      await tenant.save();

      res.status(201).json({
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }

  async getMyTenantProfile(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const userId = req.user!.userId;
      const orgId = req.user!.orgId;

      const tenant = await TenantProfile.findOne({ userId, orgId })
        .populate('unitId', 'unitNumber rent propertyId')
        .populate({
          path: 'unitId',
          populate: {
            path: 'propertyId',
            select: 'address nickname',
          },
        });

      if (!tenant) {
        throw new AppError('Tenant profile not found', 404);
      }

      res.json({
        data: tenant,
      });
    } catch (error) {
      next(error);
    }
  }
}
