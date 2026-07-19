import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { GroupMembershipStatus, NotificationType, Role } from '@avtoschoole/shared';
import { GroupsService } from '../groups/groups.service';
import { GroupStudent } from '../groups/entities/group-student.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { PaymentTransaction } from './entities/payment-transaction.entity';
import { RecordPaymentDto } from './dto/record-payment.dto';

export interface LedgerSummary {
  groupStudentId: string;
  groupId: string;
  groupName?: string;
  studentId: string;
  status: GroupMembershipStatus;
  totalAmount: number;
  paidAmount: number;
  remainingBalance: number;
}

export interface LedgerDetail extends LedgerSummary {
  transactions: PaymentTransaction[];
}

@Injectable()
export class BillingService {
  constructor(
    @InjectRepository(PaymentTransaction) private readonly transactionRepo: Repository<PaymentTransaction>,
    @InjectRepository(GroupStudent) private readonly groupStudentRepo: Repository<GroupStudent>,
    private readonly groupsService: GroupsService,
    private readonly auditLogService: AuditLogService,
    private readonly notificationsService: NotificationsService,
    private readonly i18n: I18nService,
  ) {}

  async recordPayment(
    groupStudentId: string,
    dto: RecordPaymentDto,
    currentUser: AuthenticatedUser,
  ): Promise<LedgerDetail> {
    const enrollment = await this.groupStudentRepo.findOne({
      where: { id: groupStudentId },
      relations: ['student', 'group'],
    });
    if (!enrollment) {
      throw new NotFoundException(this.i18n.t('messages.enrollment_not_found'));
    }
    await this.groupsService.getGroupForTeacherOrFail(enrollment.groupId, currentUser);

    if (enrollment.status !== GroupMembershipStatus.ACTIVE) {
      throw new BadRequestException(this.i18n.t('messages.membership_not_active'));
    }

    const paidSoFar = await this.getPaidAmount(groupStudentId);
    const remaining = Number(enrollment.totalAmount) - paidSoFar;
    if (dto.amount > remaining) {
      throw new BadRequestException(this.i18n.t('messages.payment_exceeds_balance'));
    }

    const transaction = this.transactionRepo.create({
      groupStudentId,
      amount: dto.amount,
      method: dto.method,
      recordedById: currentUser.id,
      note: dto.note ?? null,
    });
    await this.transactionRepo.save(transaction);

    await this.auditLogService.log(currentUser.id, 'billing.payment.record', 'group_student', groupStudentId, {
      amount: dto.amount,
      method: dto.method,
    });

    const newRemaining = remaining - dto.amount;
    const message = this.i18n.t('messages.payment_received_message', {
      lang: enrollment.student.language,
      args: { groupName: enrollment.group.name, amount: dto.amount, remainingBalance: newRemaining },
    });
    await this.notificationsService.create(enrollment.studentId, NotificationType.PAYMENT_RECEIVED, groupStudentId, message);

    return this.getLedger(groupStudentId, currentUser);
  }

  async getLedger(groupStudentId: string, currentUser: AuthenticatedUser): Promise<LedgerDetail> {
    const enrollment = await this.getEnrollmentOrFail(groupStudentId);
    await this.assertLedgerAccess(enrollment, currentUser);

    const transactions = await this.transactionRepo.find({
      where: { groupStudentId },
      order: { paidAt: 'DESC' },
    });
    const paidAmount = transactions.reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      groupStudentId,
      groupId: enrollment.groupId,
      studentId: enrollment.studentId,
      status: enrollment.status,
      totalAmount: Number(enrollment.totalAmount),
      paidAmount,
      remainingBalance: Number(enrollment.totalAmount) - paidAmount,
      transactions,
    };
  }

  async getLedgerForGroup(groupId: string, currentUser: AuthenticatedUser): Promise<LedgerSummary[]> {
    await this.groupsService.getGroupForTeacherOrFail(groupId, currentUser);

    const enrollments = await this.groupStudentRepo.find({
      where: { groupId },
      relations: ['student'],
    });

    return Promise.all(
      enrollments.map(async (enrollment) => {
        const paidAmount = await this.getPaidAmount(enrollment.id);
        return {
          groupStudentId: enrollment.id,
          groupId: enrollment.groupId,
          studentId: enrollment.studentId,
          status: enrollment.status,
          totalAmount: Number(enrollment.totalAmount),
          paidAmount,
          remainingBalance: Number(enrollment.totalAmount) - paidAmount,
        };
      }),
    );
  }

  async getMyLedgers(currentUser: AuthenticatedUser): Promise<LedgerDetail[]> {
    const enrollments = await this.groupStudentRepo.find({
      where: { studentId: currentUser.id },
      relations: ['group'],
      order: { joinedAt: 'DESC' },
    });

    return Promise.all(
      enrollments.map(async (enrollment) => {
        const transactions = await this.transactionRepo.find({
          where: { groupStudentId: enrollment.id },
          order: { paidAt: 'DESC' },
        });
        const paidAmount = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        return {
          groupStudentId: enrollment.id,
          groupId: enrollment.groupId,
          groupName: enrollment.group?.name,
          studentId: enrollment.studentId,
          status: enrollment.status,
          totalAmount: Number(enrollment.totalAmount),
          paidAmount,
          remainingBalance: Number(enrollment.totalAmount) - paidAmount,
          transactions,
        };
      }),
    );
  }

  /** Total payments received since a given moment, across all the teacher's groups - used by StatsService. */
  async sumPaymentsSince(currentUser: AuthenticatedUser, since: Date): Promise<number> {
    const result = await this.transactionRepo
      .createQueryBuilder('pt')
      .innerJoin('pt.groupStudent', 'gs')
      .innerJoin('gs.group', 'group')
      .where('group.teacherId = :teacherId', { teacherId: currentUser.id })
      .andWhere('pt.paidAt >= :since', { since })
      .select('COALESCE(SUM(pt.amount), 0)', 'total')
      .getRawOne<{ total: string }>();
    return Number(result?.total ?? 0);
  }

  private async getPaidAmount(groupStudentId: string): Promise<number> {
    const transactions = await this.transactionRepo.find({ where: { groupStudentId } });
    return transactions.reduce((sum, t) => sum + Number(t.amount), 0);
  }

  private async getEnrollmentOrFail(groupStudentId: string): Promise<GroupStudent> {
    const enrollment = await this.groupStudentRepo.findOne({ where: { id: groupStudentId } });
    if (!enrollment) {
      throw new NotFoundException(this.i18n.t('messages.enrollment_not_found'));
    }
    return enrollment;
  }

  private async assertLedgerAccess(enrollment: GroupStudent, currentUser: AuthenticatedUser): Promise<void> {
    if (currentUser.role === Role.STUDENT) {
      if (enrollment.studentId !== currentUser.id) {
        throw new NotFoundException(this.i18n.t('messages.enrollment_not_found'));
      }
      return;
    }
    await this.groupsService.getGroupForTeacherOrFail(enrollment.groupId, currentUser);
  }
}
