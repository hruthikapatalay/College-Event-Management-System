import prisma from '../../infrastructure/database/prisma.client';
import { NotFoundError } from '../../domain/errors/AppError';

class SettingsService {
  async getAll(category?: string) {
    return prisma.setting.findMany({
      where: category ? { category } : undefined,
      orderBy: { settingName: 'asc' },
    });
  }

  async get(name: string) {
    const setting = await prisma.setting.findUnique({ where: { settingName: name } });
    if (!setting) throw new NotFoundError(`Setting ${name} not found`);
    return setting;
  }

  async set(name: string, value: string, category = 'general') {
    return prisma.setting.upsert({
      where: { settingName: name },
      create: { settingName: name, settingValue: value, category },
      update: { settingValue: value },
    });
  }

  async getBranding() {
    const settings = await prisma.setting.findMany({ where: { category: 'branding' } });
    const branding: Record<string, string> = {};
    settings.forEach((s) => {
      branding[s.settingName] = s.settingValue;
    });
    return branding;
  }

  async updateBranding(data: Record<string, string>) {
    const updates = Object.entries(data).map(([name, value]) =>
      this.set(name, value, 'branding')
    );
    return Promise.all(updates);
  }

  async getTheme() {
    try {
      const theme = await this.get('theme');
      return JSON.parse(theme.settingValue);
    } catch {
      return { mode: 'light', primaryColor: '#2563eb', secondaryColor: '#1e40af' };
    }
  }

  async setTheme(theme: Record<string, unknown>) {
    return this.set('theme', JSON.stringify(theme), 'branding');
  }
}

class StudentService {
  async findAll(filters: {
    department?: string;
    year?: number;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { department, year, search, page = 1, limit = 20 } = filters;
    const where: Record<string, unknown> = {};
    if (department) where.department = department;
    if (year) where.year = year;
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { rollNumber: { contains: search } },
      ];
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        include: { user: { select: { id: true, username: true, status: true, role: true } } },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.student.count({ where }),
    ]);

    return { students, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { id: true, username: true, email: true, status: true } },
        registrations: { include: { event: true } },
        certificates: { include: { event: true } },
      },
    });
    if (!student) throw new NotFoundError('Student not found');
    return student;
  }

  async updateProfile(id: string, data: Partial<{
    firstName: string;
    lastName: string;
    phone: string;
    department: string;
    year: number;
    profileImage: string;
  }>) {
    return prisma.student.update({ where: { id }, data });
  }

  async globalSearch(query: string) {
    const [students, events, certificates] = await Promise.all([
      prisma.student.findMany({
        where: {
          OR: [
            { firstName: { contains: query } },
            { lastName: { contains: query } },
            { rollNumber: { contains: query } },
          ],
        },
        take: 10,
      }),
      prisma.event.findMany({
        where: {
          OR: [
            { title: { contains: query } },
            { category: { contains: query } },
          ],
        },
        take: 10,
      }),
      prisma.certificate.findMany({
        where: { certificateNumber: { contains: query } },
        include: { student: true, event: true },
        take: 10,
      }),
    ]);

    return { students, events, certificates };
  }
}

export const settingsService = new SettingsService();
export const studentService = new StudentService();
