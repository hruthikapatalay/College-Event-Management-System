import { Router } from 'express';
import { authRouter } from './auth.routes';
import { eventRouter, registrationRouter } from './event.routes';
import { attendanceRouter, certificateRouter } from './attendance.routes';
import {
  dashboardRouter,
  reportRouter,
  settingsRouter,
  studentRouter,
  searchRouter,
  notificationRouter,
} from './dashboard.routes';

export const apiRouter = Router();

apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventRouter);
apiRouter.use('/registrations', registrationRouter);
apiRouter.use('/attendance', attendanceRouter);
apiRouter.use('/certificates', certificateRouter);
apiRouter.use('/dashboard', dashboardRouter);
apiRouter.use('/reports', reportRouter);
apiRouter.use('/settings', settingsRouter);
apiRouter.use('/students', studentRouter);
apiRouter.use('/search', searchRouter);
apiRouter.use('/notifications', notificationRouter);
