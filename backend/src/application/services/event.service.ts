import { EventStatus, Prisma } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { NotFoundError, ValidationError, ConflictError } from '../../domain/errors/AppError';
import { notificationService } from './notification.service';

export interface CreateEventDto {
  title: string;
  description: string;
  category: string;
  venue: string;
  posterUrl?: string;
  startDate: Date;
  endDate: Date;
  registrationDeadline?: Date;
  maxParticipants?: number;
  organizerName?: string;
  organizerId?: string;
  status?: EventStatus;
}

export interface EventFilters {
  category?: string;
  status?: EventStatus;
  search?: string;
  startDate?: Date;
  endDate?: Date;
  page?: number;
  limit?: number;
}

class EventService {
  async create(data: CreateEventDto) {
    if (data.endDate <= data.startDate) {
      throw new ValidationError('End date must be after start date');
    }

    const event = await prisma.event.create({
      data: {
        ...data,
        status: data.status || EventStatus.draft,
      },
      include: { organizer: { select: { id: true, username: true, email: true } } },
    });

    if (event.organizerId) {
      await notificationService.notifyUser(
        event.organizerId,
        'event_created',
        `Event "${event.title}" has been created`
      );
    }

    return event;
  }

  async findAll(filters: EventFilters = {}) {
    const { category, status, search, startDate, endDate, page = 1, limit = 10 } = filters;
    const where: Prisma.EventWhereInput = {};

    if (category) where.category = category;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
        { venue: { contains: search } },
      ];
    }
    if (startDate || endDate) {
      where.startDate = {};
      if (startDate) where.startDate.gte = startDate;
      if (endDate) where.startDate.lte = endDate;
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: {
          _count: { select: { registrations: true } },
          organizer: { select: { id: true, username: true } },
        },
        orderBy: { startDate: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);

    return { events, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findById(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, username: true, email: true } },
        _count: { select: { registrations: true, attendances: true } },
      },
    });
    if (!event) throw new NotFoundError('Event not found');
    return event;
  }

  async update(id: string, data: Partial<CreateEventDto>) {
    await this.findById(id);
    return prisma.event.update({
      where: { id },
      data,
      include: { organizer: { select: { id: true, username: true } } },
    });
  }

  async delete(id: string) {
    await this.findById(id);
    await prisma.event.delete({ where: { id } });
    return { message: 'Event deleted successfully' };
  }

  async publish(id: string) {
    const event = await this.findById(id);
    if (event.status === EventStatus.cancelled) {
      throw new ValidationError('Cannot publish a cancelled event');
    }
    return prisma.event.update({
      where: { id },
      data: { status: EventStatus.published },
    });
  }

  async cancel(id: string) {
    await this.findById(id);
    return prisma.event.update({
      where: { id },
      data: { status: EventStatus.cancelled },
    });
  }

  async getCategories() {
    const categories = await prisma.event.findMany({
      select: { category: true },
      distinct: ['category'],
    });
    return categories.map((c) => c.category);
  }
}

export const eventService = new EventService();

class RegistrationService {
  async register(studentId: string, eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new NotFoundError('Event not found');
    if (event.status !== EventStatus.published) {
      throw new ValidationError('Event is not open for registration');
    }
    if (event.registrationDeadline && new Date() > event.registrationDeadline) {
      throw new ValidationError('Registration deadline has passed');
    }

    const existing = await prisma.registration.findUnique({
      where: { studentId_eventId: { studentId, eventId } },
    });
    if (existing) throw new ConflictError('Already registered for this event');

    if (event.maxParticipants) {
      const count = await prisma.registration.count({ where: { eventId } });
      if (count >= event.maxParticipants) {
        throw new ValidationError('Event is full');
      }
    }

    return prisma.registration.create({
      data: { studentId, eventId },
      include: {
        event: true,
        student: { include: { user: { select: { id: true, email: true } } } },
      },
    });
  }

  async findByEvent(eventId: string, page = 1, limit = 20) {
    const [registrations, total] = await Promise.all([
      prisma.registration.findMany({
        where: { eventId },
        include: { student: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { registrationDate: 'desc' },
      }),
      prisma.registration.count({ where: { eventId } }),
    ]);
    return { registrations, total, page, limit };
  }

  async findByStudent(studentId: string) {
    return prisma.registration.findMany({
      where: { studentId },
      include: { event: true },
      orderBy: { registrationDate: 'desc' },
    });
  }

  async approve(registrationId: string) {
    const reg = await prisma.registration.update({
      where: { id: registrationId },
      data: { approvalStatus: 'approved' },
      include: { student: { include: { user: true } }, event: true },
    });

    await notificationService.notifyUser(
      reg.student.userId,
      'registration_approved',
      `Your registration for "${reg.event.title}" has been approved`
    );

    return reg;
  }

  async reject(registrationId: string) {
    const reg = await prisma.registration.update({
      where: { id: registrationId },
      data: { approvalStatus: 'rejected' },
      include: { student: { include: { user: true } }, event: true },
    });

    await notificationService.notifyUser(
      reg.student.userId,
      'registration_rejected',
      `Your registration for "${reg.event.title}" has been rejected`
    );

    return reg;
  }
}

export const registrationService = new RegistrationService();
