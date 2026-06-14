import { Router, Request, Response, NextFunction } from 'express';
import { attendanceService, certificateGenerationService } from '../../application/services/attendance.service';
import { authenticate, authorize, authorizeRoles } from '../middlewares/auth.middleware';
import { UserRole } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { paramId } from '../utils/params';

export const attendanceRouter = Router();

attendanceRouter.post(
  '/mark',
  authenticate,
  authorize('mark_attendance'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { eventId, studentId } = req.body;
      const attendance = await attendanceService.markManual(eventId, studentId);
      res.json({ success: true, data: attendance });
    } catch (err) {
      next(err);
    }
  }
);

attendanceRouter.post(
  '/qr/generate',
  authenticate,
  authorize('mark_attendance'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await attendanceService.generateQrSession(
        req.body.eventId,
        req.body.durationMinutes
      );
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

attendanceRouter.post(
  '/qr/scan',
  authenticate,
  authorizeRoles(UserRole.student),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
      if (!student) return next(new Error('Student profile not found'));
      const attendance = await attendanceService.scanQr(
        req.body.eventId,
        req.body.token,
        student.id
      );
      res.json({ success: true, data: attendance });
    } catch (err) {
      next(err);
    }
  }
);

attendanceRouter.get(
  '/event/:eventId',
  authenticate,
  authorize('mark_attendance', 'view_registrations'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await attendanceService.getEventAttendance(paramId(req.params.eventId));
      res.json({ success: true, data: result });
    } catch (err) {
      next(err);
    }
  }
);

attendanceRouter.get(
  '/my',
  authenticate,
  authorizeRoles(UserRole.student),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
      if (!student) return next(new Error('Student profile not found'));
      const history = await attendanceService.getStudentHistory(student.id);
      res.json({ success: true, data: history });
    } catch (err) {
      next(err);
    }
  }
);

export const certificateRouter = Router();

certificateRouter.post(
  '/generate',
  authenticate,
  authorize('generate_certificates', 'manage_certificates'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { studentId, eventId } = req.body;
      if (eventId && !studentId) {
        const certs = await certificateGenerationService.generateForEvent(eventId);
        return res.json({ success: true, data: certs });
      }
      const certificate = await certificateGenerationService.generate(studentId, eventId);
      res.status(201).json({ success: true, data: certificate });
    } catch (err) {
      next(err);
    }
  }
);

certificateRouter.get(
  '/my',
  authenticate,
  authorizeRoles(UserRole.student),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const student = await prisma.student.findUnique({ where: { userId: req.user!.userId } });
      if (!student) return next(new Error('Student profile not found'));
      const certificates = await certificateGenerationService.findByStudent(student.id);
      res.json({ success: true, data: certificates });
    } catch (err) {
      next(err);
    }
  }
);

certificateRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const certificate = await certificateGenerationService.findById(paramId(req.params.id));
    res.json({ success: true, data: certificate });
  } catch (err) {
    next(err);
  }
});
