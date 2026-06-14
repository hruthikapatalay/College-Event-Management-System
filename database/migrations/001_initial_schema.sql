-- CEMS Database Schema
-- PostgreSQL 16+
-- Generated from Prisma schema

CREATE TYPE "UserRole" AS ENUM ('admin', 'coordinator', 'student');
CREATE TYPE "UserStatus" AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE "EventStatus" AS ENUM ('draft', 'published', 'ongoing', 'completed', 'cancelled');
CREATE TYPE "ApprovalStatus" AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE "AttendanceStatus" AS ENUM ('absent', 'present', 'late');
CREATE TYPE "AttendanceMethod" AS ENUM ('manual', 'qr_scan');
CREATE TYPE "NotificationType" AS ENUM ('event_created', 'registration_approved', 'registration_rejected', 'attendance_marked', 'certificate_generated', 'system');
CREATE TYPE "NotificationStatus" AS ENUM ('pending', 'sent', 'failed', 'read');

-- See backend/prisma/schema.prisma for full schema definition
-- Run migrations with: npx prisma migrate dev

-- Quick reference tables:
-- users, students, events, registrations, attendance,
-- certificates, notifications, settings, certificate_templates, qr_sessions
