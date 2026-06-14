import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { UserRole } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { config } from '../../config';
import { AuthPayload } from '../../presentation/middlewares/auth.middleware';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  ValidationError,
} from '../../domain/errors/AppError';
import { notificationService } from './notification.service';

export interface RegisterDto {
  username: string;
  email: string;
  password: string;
  role?: UserRole;
  rollNumber?: string;
  firstName?: string;
  lastName?: string;
  department?: string;
  year?: number;
  phone?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

class AuthService {
  private generateTokens(payload: AuthPayload) {
    const accessToken = jwt.sign(payload, config.auth.jwtSecret, {
      expiresIn: config.auth.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
    const refreshToken = jwt.sign(payload, config.auth.jwtRefreshSecret, {
      expiresIn: config.auth.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'],
    });
    return { accessToken, refreshToken };
  }

  async register(data: RegisterDto) {
    const existing = await prisma.user.findFirst({
      where: { OR: [{ email: data.email }, { username: data.username }] },
    });
    if (existing) throw new ConflictError('User already exists');

    const passwordHash = await bcrypt.hash(data.password, config.auth.bcryptRounds);
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const role = data.role || UserRole.student;

    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        passwordHash,
        role,
        verifyToken,
        student:
          role === UserRole.student
            ? {
                create: {
                  rollNumber: data.rollNumber || `STU${Date.now()}`,
                  firstName: data.firstName || data.username,
                  lastName: data.lastName || '',
                  email: data.email,
                  department: data.department || 'General',
                  year: data.year || 1,
                  phone: data.phone,
                },
              }
            : undefined,
      },
      include: { student: true },
    });

    await notificationService.sendEmail(
      data.email,
      'Verify your email',
      `Your verification token: ${verifyToken}`
    );

    const payload: AuthPayload = { userId: user.id, email: user.email, role: user.role };
    const tokens = this.generateTokens(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        student: user.student,
      },
      ...tokens,
    };
  }

  async login(data: LoginDto) {
    const user = await prisma.user.findUnique({
      where: { email: data.email },
      include: { student: true },
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedError('Invalid credentials');
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) throw new UnauthorizedError('Invalid credentials');

    const payload: AuthPayload = { userId: user.id, email: user.email, role: user.role };
    const tokens = this.generateTokens(payload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken },
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        student: user.student,
      },
      ...tokens,
    };
  }

  async refreshToken(token: string) {
    try {
      const payload = jwt.verify(token, config.auth.jwtRefreshSecret) as AuthPayload;
      const user = await prisma.user.findUnique({ where: { id: payload.userId } });

      if (!user || user.refreshToken !== token) {
        throw new UnauthorizedError('Invalid refresh token');
      }

      const tokens = this.generateTokens({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      await prisma.user.update({
        where: { id: user.id },
        data: { refreshToken: tokens.refreshToken },
      });

      return tokens;
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new NotFoundError('User not found');

    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date(Date.now() + 3600000);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetExpires },
    });

    await notificationService.sendEmail(
      email,
      'Password Reset',
      `Reset token: ${resetToken} (expires in 1 hour)`
    );

    return { message: 'Password reset email sent' };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await prisma.user.findFirst({
      where: {
        resetToken: token,
        resetExpires: { gt: new Date() },
      },
    });

    if (!user) throw new ValidationError('Invalid or expired reset token');

    const passwordHash = await bcrypt.hash(newPassword, config.auth.bcryptRounds);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetExpires: null },
    });

    return { message: 'Password reset successful' };
  }

  async verifyEmail(token: string) {
    const user = await prisma.user.findFirst({ where: { verifyToken: token } });
    if (!user) throw new ValidationError('Invalid verification token');

    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, verifyToken: null },
    });

    return { message: 'Email verified successfully' };
  }

  async logout(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });
    return { message: 'Logged out successfully' };
  }
}

export const authService = new AuthService();
