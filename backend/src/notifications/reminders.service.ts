import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { I18nService } from 'nestjs-i18n';
import { GroupMembershipStatus, GroupStatus, NotificationType } from '@avtoschoole/shared';
import { Group } from '../groups/entities/group.entity';
import { GroupStudent } from '../groups/entities/group-student.entity';
import { PaymentTransaction } from '../billing/entities/payment-transaction.entity';
import { Insurance } from '../insurance/entities/insurance.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from './notifications.service';

/** Generates in-app reminder notifications (debt, group ending, insurance expiry). No SMS/push - in-app only. */
@Injectable()
export class RemindersService {
  constructor(
    @InjectRepository(GroupStudent) private readonly groupStudentRepo: Repository<GroupStudent>,
    @InjectRepository(PaymentTransaction) private readonly transactionRepo: Repository<PaymentTransaction>,
    @InjectRepository(Group) private readonly groupRepo: Repository<Group>,
    @InjectRepository(Insurance) private readonly insuranceRepo: Repository<Insurance>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly notificationsService: NotificationsService,
    private readonly i18n: I18nService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async generateAllReminders(force = false): Promise<void> {
    await Promise.all([
      this.generateDebtReminders(force),
      this.generateGroupEndingReminders(),
      this.generateInsuranceReminders(),
    ]);
  }

  private async generateDebtReminders(force: boolean): Promise<void> {
    if (!force && new Date().getDate() !== 1) {
      return;
    }

    const enrollments = await this.groupStudentRepo.find({
      where: { status: GroupMembershipStatus.ACTIVE },
      relations: ['group', 'student'],
    });

    for (const enrollment of enrollments) {
      const transactions = await this.transactionRepo.find({ where: { groupStudentId: enrollment.id } });
      const paid = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
      const remaining = Number(enrollment.totalAmount) - paid;
      if (remaining <= 0) {
        continue;
      }

      const message = this.i18n.t('messages.debt_reminder_message', {
        lang: enrollment.student.language,
        args: { groupName: enrollment.group.name, amount: remaining.toLocaleString('uz-UZ') },
      });
      await this.notificationsService.createIfNotRecentlySent(
        enrollment.studentId,
        NotificationType.DEBT_REMINDER,
        enrollment.id,
        message,
        25,
      );
    }
  }

  private async generateGroupEndingReminders(): Promise<void> {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 7);
    const targetDateStr = targetDate.toISOString().slice(0, 10);

    const groups = await this.groupRepo.find({
      where: { status: GroupStatus.ACTIVE, endDate: targetDateStr },
      relations: ['members', 'members.student'],
    });

    for (const group of groups) {
      const activeMembers = group.members.filter((m) => m.status === GroupMembershipStatus.ACTIVE);
      for (const member of activeMembers) {
        const message = this.i18n.t('messages.group_ending_message', {
          lang: member.student.language,
          args: { groupName: group.name, days: 7 },
        });
        await this.notificationsService.createIfNotRecentlySent(
          member.studentId,
          NotificationType.GROUP_ENDING,
          group.id,
          message,
          30,
        );
      }

      const teacher = await this.userRepo.findOne({ where: { id: group.teacherId } });
      if (teacher) {
        const message = this.i18n.t('messages.group_ending_message', {
          lang: teacher.language,
          args: { groupName: group.name, days: 7 },
        });
        await this.notificationsService.createIfNotRecentlySent(
          teacher.id,
          NotificationType.GROUP_ENDING,
          group.id,
          message,
          30,
        );
      }
    }
  }

  /**
   * Warns about any insurance record expiring within the next 10 days - a range, not just two
   * exact-match days, so a record created (or a cron run missed) partway through the window
   * still gets caught. `createIfNotRecentlySent`'s 3-day lookback then naturally spaces out
   * repeat reminders for the same record as the deadline approaches (~10, ~7, ~4, ~1 days left)
   * without spamming daily, while each message always reports the real, current day count.
   */
  private async generateInsuranceReminders(): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const windowEnd = new Date(today);
    windowEnd.setDate(windowEnd.getDate() + 10);

    const records = await this.insuranceRepo.find({
      where: { expiresAt: Between(today.toISOString().slice(0, 10), windowEnd.toISOString().slice(0, 10)) },
      relations: ['teacher'],
    });

    for (const record of records) {
      const daysRemaining = Math.round(
        (new Date(record.expiresAt).getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );
      const message = this.i18n.t('messages.insurance_expiring_message', {
        lang: record.teacher.language,
        args: { fullName: record.fullName, days: daysRemaining },
      });
      await this.notificationsService.createIfNotRecentlySent(
        record.teacherId,
        NotificationType.INSURANCE_EXPIRING,
        record.id,
        message,
        3,
      );
    }
  }
}
