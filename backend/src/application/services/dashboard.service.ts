import { Prisma } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';

class DashboardService {
  async getAdminStats() {
    const [
      totalStudents,
      totalEvents,
      totalRegistrations,
      certificatesIssued,
      activeEvents,
      attendances,
      approvedRegistrations,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.event.count(),
      prisma.registration.count(),
      prisma.certificate.count(),
      prisma.event.count({ where: { status: { in: ['published', 'ongoing'] } } }),
      prisma.attendance.count(),
      prisma.registration.count({ where: { approvalStatus: 'approved' } }),
    ]);

    const attendancePercentage =
      approvedRegistrations > 0 ? (attendances / approvedRegistrations) * 100 : 0;

    const monthlyRegistrations = await this.getMonthlyRegistrations();
    const departmentParticipation = await this.getDepartmentParticipation();
    const eventPopularity = await this.getEventPopularity();

    return {
      widgets: {
        totalStudents,
        totalEvents,
        totalRegistrations,
        certificatesIssued,
        attendancePercentage: Math.round(attendancePercentage * 100) / 100,
        activeEvents,
      },
      charts: {
        monthlyRegistrations,
        departmentParticipation,
        eventPopularity,
        attendanceAnalytics: await this.getAttendanceAnalytics(),
      },
    };
  }

  async getCoordinatorStats(organizerId: string) {
    const [managedEvents, registrations, pendingApprovals, attendances] = await Promise.all([
      prisma.event.count({ where: { organizerId } }),
      prisma.registration.count({
        where: { event: { organizerId } },
      }),
      prisma.registration.count({
        where: { event: { organizerId }, approvalStatus: 'pending' },
      }),
      prisma.attendance.count({
        where: { event: { organizerId } },
      }),
    ]);

    return {
      managedEvents,
      registrationCounts: registrations,
      attendanceStats: attendances,
      pendingApprovals,
    };
  }

  async getStudentStats(studentId: string) {
    const now = new Date();
    const [upcomingEvents, registeredEvents, attendanceHistory, earnedCertificates] =
      await Promise.all([
        prisma.event.findMany({
          where: { status: 'published', startDate: { gt: now } },
          take: 5,
          orderBy: { startDate: 'asc' },
        }),
        prisma.registration.findMany({
          where: { studentId },
          include: { event: true },
          orderBy: { registrationDate: 'desc' },
          take: 10,
        }),
        prisma.attendance.findMany({
          where: { studentId },
          include: { event: true },
          orderBy: { attendanceTime: 'desc' },
          take: 10,
        }),
        prisma.certificate.findMany({
          where: { studentId },
          include: { event: true },
          orderBy: { issueDate: 'desc' },
        }),
      ]);

    return { upcomingEvents, registeredEvents, attendanceHistory, earnedCertificates };
  }

  private async getMonthlyRegistrations() {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const registrations = await prisma.registration.findMany({
      where: { registrationDate: { gte: sixMonthsAgo } },
      select: { registrationDate: true },
    });

    const monthly: Record<string, number> = {};
    registrations.forEach((r) => {
      const key = `${r.registrationDate.getFullYear()}-${String(r.registrationDate.getMonth() + 1).padStart(2, '0')}`;
      monthly[key] = (monthly[key] || 0) + 1;
    });

    return Object.entries(monthly).map(([month, count]) => ({ month, count }));
  }

  private async getDepartmentParticipation() {
    const students = await prisma.student.findMany({
      include: { registrations: true },
    });

    const deptMap: Record<string, number> = {};
    students.forEach((s) => {
      deptMap[s.department] = (deptMap[s.department] || 0) + s.registrations.length;
    });

    return Object.entries(deptMap).map(([department, count]) => ({ department, count }));
  }

  private async getEventPopularity() {
    const events = await prisma.event.findMany({
      include: { _count: { select: { registrations: true } } },
      orderBy: { registrations: { _count: 'desc' } },
      take: 10,
    });

    return events.map((e) => ({
      eventId: e.id,
      title: e.title,
      registrations: e._count.registrations,
    }));
  }

  private async getAttendanceAnalytics() {
    const events = await prisma.event.findMany({
      where: { status: { in: ['completed', 'ongoing'] } },
      include: {
        _count: { select: { attendances: true, registrations: true } },
      },
      take: 10,
    });

    return events.map((e) => ({
      eventId: e.id,
      title: e.title,
      attendance: e._count.attendances,
      registrations: e._count.registrations,
      rate: e._count.registrations > 0
        ? Math.round((e._count.attendances / e._count.registrations) * 100)
        : 0,
    }));
  }
}

class ReportService {
  async getEventReport(filters: { startDate?: Date; endDate?: Date; category?: string }) {
    const where: Prisma.EventWhereInput = {};
    if (filters.category) where.category = filters.category;
    if (filters.startDate || filters.endDate) {
      where.startDate = {};
      if (filters.startDate) where.startDate.gte = filters.startDate;
      if (filters.endDate) where.startDate.lte = filters.endDate;
    }

    return prisma.event.findMany({
      where,
      include: {
        _count: { select: { registrations: true, attendances: true, certificates: true } },
      },
      orderBy: { startDate: 'desc' },
    });
  }

  async getAttendanceReport(filters: {
    eventId?: string;
    department?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const where: Prisma.AttendanceWhereInput = {};
    if (filters.eventId) where.eventId = filters.eventId;
    if (filters.department) where.student = { department: filters.department };
    if (filters.startDate || filters.endDate) {
      where.attendanceTime = {};
      if (filters.startDate) where.attendanceTime.gte = filters.startDate;
      if (filters.endDate) where.attendanceTime.lte = filters.endDate;
    }

    return prisma.attendance.findMany({
      where,
      include: { student: true, event: true },
      orderBy: { attendanceTime: 'desc' },
    });
  }

  async getRegistrationReport(filters: {
    eventId?: string;
    department?: string;
    approvalStatus?: string;
  }) {
    const where: Prisma.RegistrationWhereInput = {};
    if (filters.eventId) where.eventId = filters.eventId;
    if (filters.department) where.student = { department: filters.department };
    if (filters.approvalStatus) {
      where.approvalStatus = filters.approvalStatus as 'pending' | 'approved' | 'rejected';
    }

    return prisma.registration.findMany({
      where,
      include: { student: true, event: true },
      orderBy: { registrationDate: 'desc' },
    });
  }

  async getDepartmentReport() {
    const students = await prisma.student.findMany({
      include: {
        registrations: { include: { event: true } },
        attendances: true,
        certificates: true,
      },
    });

    const report: Record<string, {
      department: string;
      students: number;
      registrations: number;
      attendances: number;
      certificates: number;
    }> = {};

    students.forEach((s) => {
      if (!report[s.department]) {
        report[s.department] = {
          department: s.department,
          students: 0,
          registrations: 0,
          attendances: 0,
          certificates: 0,
        };
      }
      report[s.department].students++;
      report[s.department].registrations += s.registrations.length;
      report[s.department].attendances += s.attendances.length;
      report[s.department].certificates += s.certificates.length;
    });

    return Object.values(report);
  }

  async getCertificateReport(filters: { startDate?: Date; endDate?: Date; eventId?: string }) {
    const where: Prisma.CertificateWhereInput = {};
    if (filters.eventId) where.eventId = filters.eventId;
    if (filters.startDate || filters.endDate) {
      where.issueDate = {};
      if (filters.startDate) where.issueDate.gte = filters.startDate;
      if (filters.endDate) where.issueDate.lte = filters.endDate;
    }

    return prisma.certificate.findMany({
      where,
      include: { student: true, event: true },
      orderBy: { issueDate: 'desc' },
    });
  }

  exportToCsv(data: Record<string, unknown>[]): string {
    if (data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const rows = data.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? '')).join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  }
}

export const dashboardService = new DashboardService();
export const reportService = new ReportService();
