import { Request, Response, NextFunction } from 'express';
import { Property } from '../../models/Property';
import { AppError } from '../../middleware/errorHandler';
import { createPropertySchema, getPropertiesQuerySchema } from './validators';

export class PropertiesController {
  async createProperty(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const validated = createPropertySchema.parse(req.body);
      const orgId = req.user!.orgId;

      const property = new Property({
        ...validated,
        orgId,
      });

      await property.save();

      res.status(201).json({
        data: property,
      });
    } catch (error) {
      next(error);
    }
  }

  async getProperties(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const query = getPropertiesQuerySchema.parse(req.query);
      const orgId = req.user!.orgId;

      const filter: any = { orgId };

      if (query.city) {
        filter['address.city'] = new RegExp(query.city, 'i');
      }

      if (query.state) {
        filter['address.state'] = query.state.toUpperCase();
      }

      const page = query.page || 1;
      const limit = query.limit || 10;
      const skip = (page - 1) * limit;

      const [properties, total] = await Promise.all([
        Property.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
        Property.countDocuments(filter),
      ]);

      res.json({
        data: properties,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getPropertyById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const { id } = req.params;
      const orgId = req.user!.orgId;

      const property = await Property.findOne({ _id: id, orgId });

      if (!property) {
        throw new AppError('Property not found', 404);
      }

      res.json({
        data: property,
      });
    } catch (error) {
      next(error);
    }
  }
}
