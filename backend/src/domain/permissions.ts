import { UserRole } from '@prisma/client';

export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  admin: [
    'manage_students',
    'manage_events',
    'manage_registrations',
    'manage_coordinators',
    'manage_certificates',
    'view_reports',
    'configure_system',
    'manage_branding',
    'manage_notifications',
  ],
  coordinator: [
    'create_events',
    'edit_events',
    'delete_events',
    'view_registrations',
    'approve_participants',
    'mark_attendance',
    'generate_certificates',
  ],
  student: [
    'register',
    'login',
    'update_profile',
    'browse_events',
    'register_events',
    'download_certificates',
    'view_participation_history',
  ],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function hasAnyPermission(role: UserRole, permissions: string[]): boolean {
  return permissions.some((p) => hasPermission(role, p));
}
