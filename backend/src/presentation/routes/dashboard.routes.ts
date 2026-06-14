import { Router, Request, Response, NextFunction } from 'express';
import { dashboardService, reportService } from '../../application/services/dashboard.service';
import { settingsService, studentService } from '../../application/services/settings.service';
import { notificationService } from '../../application/services/notification.service';
import { authenticate, authorize, authorizeRoles } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { paramId } from '../utils/params';

export const dashboardRouter = Router();

dashboardRouter.get('/', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    let data;
    switch (req.user!.role) {
      case UserRole.admin:
        data = await dashboardService.getAdminStats();
        break;
      case UserRole.coordinator:
        data = await dashboardService.getCoordinatorStats(req.user!.userId);
        break;
      case UserRole.student: {
        const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
        if (!student) return next(new Error('Student profile not found'));
        data = await dashboardService.getStudentStats(student.id);
        break;
      }
      default:
        data = {};
    }
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

export const reportRouter = Router();

reportRouter.get(
  '/events',
  authenticate,
  authorize('view_reports'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reportService.getEventReport({
        category: req.query.category as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      });
      if (req.query.format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=events-report.csv');
        return res.send(reportService.exportToCsv(data as unknown as Record<string, unknown>[]));
      }
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

reportRouter.get(
  '/attendance',
  authenticate,
  authorize('view_reports'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reportService.getAttendanceReport({
        eventId: req.query.eventId as string,
        department: req.query.department as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      });
      if (req.query.format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        return res.send(reportService.exportToCsv(data as unknown as Record<string, unknown>[]));
      }
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

reportRouter.get(
  '/registrations',
  authenticate,
  authorize('view_reports'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reportService.getRegistrationReport({
        eventId: req.query.eventId as string,
        department: req.query.department as string,
        approvalStatus: req.query.approvalStatus as string,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

reportRouter.get(
  '/departments',
  authenticate,
  authorize('view_reports'),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reportService.getDepartmentReport();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

reportRouter.get(
  '/certificates',
  authenticate,
  authorize('view_reports'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await reportService.getCertificateReport({
        eventId: req.query.eventId as string,
        startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
        endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      });
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  }
);

export const settingsRouter = Router();

settingsRouter.get('/', authenticate, authorize('configure_system'), async (_req, res, next) => {
  try {
    const settings = await settingsService.getAll();
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/', authenticate, authorize('configure_system'), async (req, res, next) => {
  try {
    const { name, value, category } = req.body;
    const setting = await settingsService.set(name, value, category);
    res.json({ success: true, data: setting });
  } catch (err) {
    next(err);
  }
});

settingsRouter.get('/branding', async (_req, res, next) => {
  try {
    const branding = await settingsService.getBranding();
    res.json({ success: true, data: branding });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/branding', authenticate, authorize('manage_branding'), async (req, res, next) => {
  try {
    const result = await settingsService.updateBranding(req.body);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

settingsRouter.get('/theme', async (_req, res, next) => {
  try {
    const theme = await settingsService.getTheme();
    res.json({ success: true, data: theme });
  } catch (err) {
    next(err);
  }
});

settingsRouter.put('/theme', authenticate, authorize('manage_branding'), async (req, res, next) => {
  try {
    const theme = await settingsService.setTheme(req.body);
    res.json({ success: true, data: theme });
  } catch (err) {
    next(err);
  }
});

export const studentRouter = Router();

studentRouter.get('/', authenticate, authorize('manage_students'), async (req, res, next) => {
  try {
    const result = await studentService.findAll({
      department: req.query.department as string,
      year: req.query.year ? parseInt(req.query.year as string) : undefined,
      search: req.query.search as string,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 20,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

studentRouter.get('/:id', authenticate, async (req, res, next) => {
  try {
    const student = await studentService.findById(paramId(req.params.id));
    res.json({ success: true, data: student });
  } catch (err) {
    next(err);
  }
});

studentRouter.put('/profile', authenticate, authorizeRoles(UserRole.student), async (req, res, next) => {
  try {
    const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
    if (!student) return next(new Error('Student profile not found'));
    const updated = await studentService.updateProfile(student.id, req.body);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

export const searchRouter = Router();

searchRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const query = req.query.q as string;
    if (!query) return res.json({ success: true, data: { students: [], events: [], certificates: [] } });
    const results = await studentService.globalSearch(query);
    res.json({ success: true, data: results });
  } catch (err) {
    next(err);
  }
});

export const notificationRouter = Router();

notificationRouter.get('/', authenticate, async (req, res, next) => {
  try {
    const result = await notificationService.getUserNotifications(req.user!.userId);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    await notificationService.markAsRead(paramId(req.params.id), req.user!.userId);
    res.json({ success: true, data: { message: 'Marked as read' } });
  } catch (err) {
    next(err);
  }
});
