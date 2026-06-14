import { PrismaClient, UserRole, EventStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const passwordHash = await bcrypt.hash('Password@123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@college.edu' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@college.edu',
      passwordHash,
      role: UserRole.admin,
      emailVerified: true,
      status: 'active',
    },
  });

  const coordinator = await prisma.user.upsert({
    where: { email: 'coordinator@college.edu' },
    update: {},
    create: {
      username: 'coordinator',
      email: 'coordinator@college.edu',
      passwordHash,
      role: UserRole.coordinator,
      emailVerified: true,
      status: 'active',
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student@college.edu' },
    update: {},
    create: {
      username: 'john_doe',
      email: 'student@college.edu',
      passwordHash,
      role: UserRole.student,
      emailVerified: true,
      status: 'active',
      student: {
        create: {
          rollNumber: 'CS2024001',
          firstName: 'John',
          lastName: 'Doe',
          email: 'student@college.edu',
          phone: '+1234567890',
          department: 'Computer Science',
          year: 3,
        },
      },
    },
    include: { student: true },
  });

  const events = await Promise.all([
    prisma.event.upsert({
      where: { id: 'seed-event-1' },
      update: {},
      create: {
        id: 'seed-event-1',
        title: 'Tech Symposium 2026',
        description: 'Annual technology symposium featuring industry experts and student projects.',
        category: 'Technical',
        venue: 'Main Auditorium',
        startDate: new Date('2026-07-15T09:00:00'),
        endDate: new Date('2026-07-15T17:00:00'),
        registrationDeadline: new Date('2026-07-10T23:59:59'),
        maxParticipants: 200,
        organizerId: coordinator.id,
        organizerName: 'CS Department',
        status: EventStatus.published,
      },
    }),
    prisma.event.upsert({
      where: { id: 'seed-event-2' },
      update: {},
      create: {
        id: 'seed-event-2',
        title: 'Cultural Fest',
        description: 'Inter-college cultural festival with music, dance, and art competitions.',
        category: 'Cultural',
        venue: 'Open Air Theatre',
        startDate: new Date('2026-08-20T10:00:00'),
        endDate: new Date('2026-08-22T18:00:00'),
        registrationDeadline: new Date('2026-08-15T23:59:59'),
        maxParticipants: 500,
        organizerId: coordinator.id,
        status: EventStatus.published,
      },
    }),
    prisma.event.upsert({
      where: { id: 'seed-event-3' },
      update: {},
      create: {
        id: 'seed-event-3',
        title: 'Sports Day',
        description: 'Annual sports day with track and field events.',
        category: 'Sports',
        venue: 'Sports Complex',
        startDate: new Date('2026-09-05T08:00:00'),
        endDate: new Date('2026-09-05T16:00:00'),
        maxParticipants: 300,
        status: EventStatus.draft,
      },
    }),
  ]);

  if (studentUser.student) {
    await prisma.registration.upsert({
      where: {
        studentId_eventId: {
          studentId: studentUser.student.id,
          eventId: events[0].id,
        },
      },
      update: {},
      create: {
        studentId: studentUser.student.id,
        eventId: events[0].id,
        approvalStatus: 'approved',
        attendanceStatus: 'present',
      },
    });

    await prisma.attendance.upsert({
      where: {
        eventId_studentId: {
          eventId: events[0].id,
          studentId: studentUser.student.id,
        },
      },
      update: {},
      create: {
        eventId: events[0].id,
        studentId: studentUser.student.id,
        attendanceMethod: 'manual',
      },
    });
  }

  const settings = [
    { settingName: 'college_name', settingValue: 'State Engineering College', category: 'branding' },
    { settingName: 'primary_color', settingValue: '#2563eb', category: 'branding' },
    { settingName: 'secondary_color', settingValue: '#1e40af', category: 'branding' },
    { settingName: 'footer_text', settingValue: '© 2026 State Engineering College', category: 'branding' },
    { settingName: 'auth_provider', settingValue: 'jwt', category: 'system' },
    { settingName: 'db_provider', settingValue: 'mysql', category: 'system' },
    { settingName: 'notification_email', settingValue: 'true', category: 'notifications' },
    { settingName: 'notification_in_app', settingValue: 'true', category: 'notifications' },
  ];

  for (const setting of settings) {
    await prisma.setting.upsert({
      where: { settingName: setting.settingName },
      update: { settingValue: setting.settingValue },
      create: setting,
    });
  }

  await prisma.certificateTemplate.upsert({
    where: { id: 'default-template' },
    update: {},
    create: {
      id: 'default-template',
      name: 'Default Certificate',
      description: 'Standard participation certificate template',
      templateUrl: '/templates/default.pdf',
      isDefault: true,
    },
  });

  console.log('Seed completed!');
  console.log('Demo accounts:');
  console.log('  Admin: admin@college.edu / Password@123');
  console.log('  Coordinator: coordinator@college.edu / Password@123');
  console.log('  Student: student@college.edu / Password@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
