import crypto from 'crypto';
import QRCode from 'qrcode';
import { AttendanceMethod } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { NotFoundError, ValidationError } from '../../domain/errors/AppError';
import { notificationService } from './notification.service';
import { certificateService } from './certificate.service';

class AttendanceService {
  async markManual(eventId: string, studentId: string) {
    const registration = await prisma.registration.findUnique({
      where: { studentId_eventId: { studentId, eventId } },
      include: { student: { include: { user: true } }, event: true },
    });

    if (!registration) throw new NotFoundError('Registration not found');
    if (registration.approvalStatus !== 'approved') {
      throw new ValidationError('Student registration not approved');
    }

    const attendance = await prisma.attendance.upsert({
      where: { eventId_studentId: { eventId, studentId } },
      create: {
        eventId,
        studentId,
        attendanceMethod: AttendanceMethod.manual,
      },
      update: {
        attendanceTime: new Date(),
        attendanceMethod: AttendanceMethod.manual,
      },
      include: { student: true, event: true },
    });

    await prisma.registration.update({
      where: { studentId_eventId: { studentId, eventId } },
      data: { attendanceStatus: 'present' },
    });

    await notificationService.notifyUser(
      registration.student.userId,
      'attendance_marked',
      `Attendance marked for "${registration.event.title}"`
    );

    return attendance;
  }

  async generateQrSession(eventId: string, durationMinutes = 30) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundError('Event not found');

    await prisma.qrSession.updateMany({
      where: { eventId, isActive: true },
      data: { isActive: false },
    });

    const token = crypto.randomBytes(32).toString('hex');
    const session = await prisma.qrSession.create({
      data: {
        eventId,
        token,
        expiresAt: new Date(Date.now() + durationMinutes * 60 * 1000),
      },
    });

    const qrDataUrl = await QRCode.toDataURL(
      JSON.stringify({ eventId, token: session.token, type: 'attendance' })
    );

    return { session, qrDataUrl };
  }

  async scanQr(eventId: string, token: string, studentId: string) {
    const session = await prisma.qrSession.findFirst({
      where: { eventId, token, isActive: true, expiresAt: { gt: new Date() } },
    });

    if (!session) throw new ValidationError('Invalid or expired QR code');

    const registration = await prisma.registration.findUnique({
      where: { studentId_eventId: { studentId, eventId } },
      include: { student: { include: { user: true } }, event: true },
    });

    if (!registration) throw new NotFoundError('Not registered for this event');
    if (registration.approvalStatus !== 'approved') {
      throw new ValidationError('Registration not approved');
    }

    const attendance = await prisma.attendance.upsert({
      where: { eventId_studentId: { eventId, studentId } },
      create: {
        eventId,
        studentId,
        attendanceMethod: AttendanceMethod.qr_scan,
      },
      update: {
        attendanceTime: new Date(),
        attendanceMethod: AttendanceMethod.qr_scan,
      },
      include: { student: true, event: true },
    });

    await prisma.registration.update({
      where: { studentId_eventId: { studentId, eventId } },
      data: { attendanceStatus: 'present' },
    });

    await notificationService.notifyUser(
      registration.student.userId,
      'attendance_marked',
      `QR attendance recorded for "${registration.event.title}"`
    );

    return attendance;
  }

  async getEventAttendance(eventId: string) {
    const [attendances, totalRegistered] = await Promise.all([
      prisma.attendance.findMany({
        where: { eventId },
        include: { student: true },
        orderBy: { attendanceTime: 'desc' },
      }),
      prisma.registration.count({
        where: { eventId, approvalStatus: 'approved' },
      }),
    ]);

    return {
      attendances,
      totalPresent: attendances.length,
      totalRegistered,
      percentage: totalRegistered > 0 ? (attendances.length / totalRegistered) * 100 : 0,
    };
  }

  async getStudentHistory(studentId: string) {
    return prisma.attendance.findMany({
      where: { studentId },
      include: { event: true },
      orderBy: { attendanceTime: 'desc' },
    });
  }
}

export const attendanceService = new AttendanceService();

class CertificateServiceInternal {
  async generate(studentId: string, eventId: string) {
    const attendance = await prisma.attendance.findUnique({
      where: { eventId_studentId: { eventId, studentId } },
    });
    if (!attendance) throw new ValidationError('Attendance required for certificate');

    const existing = await prisma.certificate.findUnique({
      where: { studentId_eventId: { studentId, eventId } },
    });
    if (existing) return existing;

    const [student, event] = await Promise.all([
      prisma.student.findUnique({ where: { id: studentId }, include: { user: true } }),
      prisma.event.findUnique({ where: { id: eventId } }),
    ]);

    if (!student || !event) throw new NotFoundError('Student or event not found');

    const certificateNumber = `CERT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const certificateUrl = await certificateService.generatePdf({
      certificateNumber,
      studentName: `${student.firstName} ${student.lastName}`,
      eventTitle: event.title,
      eventDate: event.endDate,
      department: student.department,
    });

    const certificate = await prisma.certificate.create({
      data: {
        studentId,
        eventId,
        certificateNumber,
        certificateUrl,
      },
      include: { student: true, event: true },
    });

    await notificationService.notifyUser(
      student.userId,
      'certificate_generated',
      `Certificate generated for "${event.title}"`
    );

    return certificate;
  }

  async generateForEvent(eventId: string) {
    const attendances = await prisma.attendance.findMany({ where: { eventId } });
    const results = [];
    for (const att of attendances) {
      try {
        const cert = await this.generate(att.studentId, eventId);
        results.push(cert);
      } catch {
        // skip if already exists
      }
    }
    return results;
  }

  async findByStudent(studentId: string) {
    return prisma.certificate.findMany({
      where: { studentId },
      include: { event: true },
      orderBy: { issueDate: 'desc' },
    });
  }

  async findById(id: string) {
    const cert = await prisma.certificate.findUnique({
      where: { id },
      include: { student: true, event: true },
    });
    if (!cert) throw new NotFoundError('Certificate not found');
    return cert;
  }
}

export const certificateGenerationService = new CertificateServiceInternal();
