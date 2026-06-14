import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { eventService, registrationService } from '../../application/services/event.service';
import { authenticate, authorize, authorizeRoles } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';
import { paramId } from '../utils/params';

const createEventSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.string().min(1),
  venue: z.string().min(1),
  posterUrl: z.string().optional(),
  startDate: z.string().transform((s) => new Date(s)),
  endDate: z.string().transform((s) => new Date(s)),
  registrationDeadline: z.string().optional().transform((s) => (s ? new Date(s) : undefined)),
  maxParticipants: z.number().optional(),
  organizerName: z.string().optional(),
  status: z.enum(['draft', 'published', 'ongoing', 'completed', 'cancelled']).optional(),
});

export const eventRouter = Router();

eventRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await eventService.findAll({
      category: req.query.category as string,
      status: req.query.status as never,
      search: req.query.search as string,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 10,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

eventRouter.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await eventService.getCategories();
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
});

eventRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const event = await eventService.findById(paramId(req.params.id));
    res.json({ success: true, data: event });
  } catch (err) {
    next(err);
  }
});

eventRouter.post(
  '/',
  authenticate,
  authorize('create_events', 'manage_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = createEventSchema.parse(req.body);
      const event = await eventService.create({
        ...data,
        organizerId: req.user!.role === UserRole.coordinator ? req.user!.userId : undefined,
      });
      res.status(201).json({ success: true, data: event });
    } catch (err) {
      next(err);
    }
  }
);

eventRouter.put(
  '/:id',
  authenticate,
  authorize('edit_events', 'manage_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = await eventService.update(paramId(req.params.id), req.body);
      res.json({ success: true, data: event });
    } catch (err) {
      next(err);
    }
  }
);

eventRouter.delete(
  '/:id',
  authenticate,
  authorize('delete_events', 'manage_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await eventService.delete(paramId(req.params.id));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

eventRouter.patch(
  '/:id/publish',
  authenticate,
  authorize('edit_events', 'manage_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = await eventService.publish(paramId(req.params.id));
      res.json({ success: true, data: event });
    } catch (err) {
      next(err);
    }
  }
);

eventRouter.patch(
  '/:id/cancel',
  authenticate,
  authorize('edit_events', 'manage_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const event = await eventService.cancel(paramId(req.params.id));
      res.json({ success: true, data: event });
    } catch (err) {
      next(err);
    }
  }
);

export const registrationRouter = Router();

registrationRouter.post(
  '/',
  authenticate,
  authorize('register_events'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const student = await import('../../infrastructure/database/prisma.client').then((m) =>
        m.default.student.findUnique({ where: { userId: req.user!.userId } })
      );
      if (!student) return next(new Error('Student profile not found'));
      const registration = await registrationService.register(student.id, req.body.eventId);
      res.status(201).json({ success: true, data: registration });
    } catch (err) {
      next(err);
    }
  }
);

registrationRouter.get(
  '/event/:eventId',
  authenticate,
  authorize('view_registrations', 'manage_registrations'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await registrationService.findByEvent(paramId(req.params.eventId));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

registrationRouter.get(
  '/my',
  authenticate,
  authorizeRoles(UserRole.student),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const student = await import('../../infrastructure/database/prisma.client').then((m) =>
        m.default.student.findUnique({ where: { userId: req.user!.userId } })
      );
      if (!student) return next(new Error('Student profile not found'));
      const registrations = await registrationService.findByStudent(student.id);
      res.json({ success: true, data: registrations });
    } catch (err) {
      next(err);
    }
  }
);

registrationRouter.patch(
  '/:id/approve',
  authenticate,
  authorize('approve_participants', 'manage_registrations'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const registration = await registrationService.approve(paramId(req.params.id));
      res.json({ success: true, data: registration });
    } catch (err) {
      next(err);
    }
  }
);

registrationRouter.patch(
  '/:id/reject',
  authenticate,
  authorize('approve_participants', 'manage_registrations'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const registration = await registrationService.reject(paramId(req.params.id));
      res.json({ success: true, data: registration });
    } catch (err) {
      next(err);
    }
  }
);
