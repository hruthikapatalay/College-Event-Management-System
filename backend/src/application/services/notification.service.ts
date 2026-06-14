import nodemailer from 'nodemailer';
import { NotificationType } from '@prisma/client';
import prisma from '../../infrastructure/database/prisma.client';
import { config } from '../../config';

class NotificationService {
  private transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: false,
    auth: config.email.user ? { user: config.email.user, pass: config.email.pass } : undefined,
  });

  async sendEmail(to: string, subject: string, text: string) {
    if (!config.email.user) {
      console.log(`[Email Mock] To: ${to}, Subject: ${subject}, Body: ${text}`);
      return { success: true, mock: true };
    }

    try {
      await this.transporter.sendMail({
        from: config.email.from,
        to,
        subject,
        text,
      });
      return { success: true };
    } catch (error) {
      console.error('Email send failed:', error);
      return { success: false, error };
    }
  }

  async notifyUser(userId: string, type: NotificationType, message: string) {
    const notification = await prisma.notification.create({
      data: { userId, type, message, status: 'pending' },
    });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user) {
      const emailResult = await this.sendEmail(user.email, `CEMS: ${type.replace(/_/g, ' ')}`, message);
      await prisma.notification.update({
        where: { id: notification.id },
        data: { status: emailResult.success ? 'sent' : 'failed' },
      });
    }

    return notification;
  }

  async getUserNotifications(userId: string, page = 1, limit = 20) {
    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.notification.count({ where: { userId } }),
    ]);
    return { notifications, total, page, limit };
  }

  async markAsRead(notificationId: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { status: 'read' },
    });
  }
}

export const notificationService = new NotificationService();
