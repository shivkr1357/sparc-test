import { Request, Response, NextFunction } from 'express';
import { Unit } from '../../models/Unit';
import { Property } from '../../models/Property';
import { AppError } from '../../middleware/errorHandler';
import { createUnitSchema } from './validators';

export class UnitsController {
  async createUnit(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: propertyId } = req.params;
      const validated = createUnitSchema.parse(req.body);
      const orgId = req.user!.orgId;

      // Verify property exists and belongs to org
      const property = await Property.findOne({ _id: propertyId, orgId });
      if (!property) {
        throw new AppError('Property not found', 404);
      }

      const unit = new Unit({
        ...validated,
        propertyId,
        orgId,
      });

      await unit.save();

      res.status(201).json({
        data: unit,
      });
    } catch (error) {
      next(error);
    }
  }

  async getUnits(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id: propertyId } = req.params;
      const orgId = req.user!.orgId;

      // Verify property exists and belongs to org
      const property = await Property.findOne({ _id: propertyId, orgId });
      if (!property) {
        throw new AppError('Property not found', 404);
      }

      const units = await Unit.find({ propertyId, orgId }).sort({ unitNumber: 1 });

      res.json({
        data: units,
      });
    } catch (error) {
      next(error);
    }
  }
}
