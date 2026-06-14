import { hasPermission, ROLE_PERMISSIONS } from '../../src/domain/permissions';
import { UserRole } from '@prisma/client';

describe('Permissions', () => {
  it('admin should have manage_students permission', () => {
    expect(hasPermission(UserRole.admin, 'manage_students')).toBe(true);
  });

  it('student should not have manage_students permission', () => {
    expect(hasPermission(UserRole.admin, 'manage_students')).toBe(true);
    expect(hasPermission(UserRole.student, 'manage_students')).toBe(false);
  });

  it('coordinator should have create_events permission', () => {
    expect(hasPermission(UserRole.coordinator, 'create_events')).toBe(true);
  });

  it('should have permissions defined for all roles', () => {
    expect(ROLE_PERMISSIONS.admin.length).toBeGreaterThan(0);
    expect(ROLE_PERMISSIONS.coordinator.length).toBeGreaterThan(0);
    expect(ROLE_PERMISSIONS.student.length).toBeGreaterThan(0);
  });
});

describe('AppError', () => {
  it('should create error with status code', async () => {
    const { AppError, NotFoundError } = await import('../../src/domain/errors/AppError');
    const error = new NotFoundError('Test not found');
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe('Test not found');
    expect(error).toBeInstanceOf(AppError);
  });
});

describe('Config', () => {
  it('should load default config values', async () => {
    const { config } = await import('../../src/config');
    expect(config.port).toBeDefined();
    expect(config.auth.jwtSecret).toBeDefined();
  });
});
