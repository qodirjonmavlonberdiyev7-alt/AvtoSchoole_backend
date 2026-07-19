import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { NotificationType } from '@avtoschoole/shared';
import { PaginatedResult } from '../common/dto/pagination-query.dto';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Notification } from './entities/notification.entity';
import { FindNotificationsQueryDto } from './dto/find-notifications-query.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly notificationRepo: Repository<Notification>,
    private readonly i18n: I18nService,
  ) {}

  async findMy(
    query: FindNotificationsQueryDto,
    currentUser: AuthenticatedUser,
  ): Promise<PaginatedResult<Notification>> {
    const [items, total] = await this.notificationRepo.findAndCount({
      where: { userId: currentUser.id, ...(query.unreadOnly === 'true' ? { isRead: false } : {}) },
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total, page: query.page, limit: query.limit };
  }

  async countUnread(currentUser: AuthenticatedUser): Promise<{ count: number }> {
    const count = await this.notificationRepo.count({ where: { userId: currentUser.id, isRead: false } });
    return { count };
  }

  async markRead(id: string, currentUser: AuthenticatedUser): Promise<Notification> {
    const notification = await this.notificationRepo.findOne({ where: { id, userId: currentUser.id } });
    if (!notification) {
      throw new NotFoundException(this.i18n.t('messages.notification_not_found'));
    }
    notification.isRead = true;
    return this.notificationRepo.save(notification);
  }

  async markAllRead(currentUser: AuthenticatedUser): Promise<void> {
    await this.notificationRepo.update({ userId: currentUser.id, isRead: false }, { isRead: true });
  }

  /** One-off event notification (e.g. payment received) - always creates, no dedup window. */
  async create(userId: string, type: NotificationType, relatedId: string, message: string): Promise<void> {
    const notification = this.notificationRepo.create({ userId, type, relatedId, message });
    await this.notificationRepo.save(notification);
  }

  /** Used only by the reminders cron generator - avoids re-notifying within the given lookback window. */
  async createIfNotRecentlySent(
    userId: string,
    type: NotificationType,
    relatedId: string,
    message: string,
    lookbackDays: number,
  ): Promise<void> {
    const since = new Date();
    since.setDate(since.getDate() - lookbackDays);

    const existing = await this.notificationRepo.findOne({
      where: { userId, type, relatedId, createdAt: MoreThan(since) },
    });
    if (existing) {
      return;
    }

    const notification = this.notificationRepo.create({ userId, type, relatedId, message });
    await this.notificationRepo.save(notification);
  }
}
