import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { StudentTransferDto, TransferDirection } from '@avtoschoole/shared';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { GroupsService } from '../groups/groups.service';
import { StudentTransfer } from './entities/student-transfer.entity';
import { CreateTransferDto } from './dto/create-transfer.dto';

export interface CreateTransferResult {
  transfer: StudentTransferDto;
}

@Injectable()
export class TransfersService {
  constructor(
    @InjectRepository(StudentTransfer) private readonly transferRepo: Repository<StudentTransfer>,
    private readonly groupsService: GroupsService,
    private readonly i18n: I18nService,
  ) {}

  /**
   * "Given" transfers link an already-enrolled student (groupStudentId). "Received" transfers are
   * usually a brand-new student the teacher hasn't added anywhere yet, so this also accepts
   * groupId + (studentId | fullName+phone+password) and enrolls them on the fly via GroupsService,
   * reusing the exact same new/existing-student logic as the regular "add student" flow.
   */
  async create(dto: CreateTransferDto, currentUser: AuthenticatedUser): Promise<CreateTransferResult> {
    let groupStudentId = dto.groupStudentId;

    if (!groupStudentId) {
      if (!dto.groupId) {
        throw new BadRequestException(this.i18n.t('messages.transfer_target_required'));
      }
      const result = await this.groupsService.addStudent(
        dto.groupId,
        { studentId: dto.studentId, fullName: dto.fullName, phone: dto.phone, password: dto.password },
        currentUser,
      );
      groupStudentId = result.member.id;
    } else {
      const membership = await this.groupsService.getGroupStudentOrFail(groupStudentId, currentUser);
      if (dto.direction === TransferDirection.GIVEN) {
        // The student is leaving for another branch - drop them from the group automatically,
        // the same as the regular "remove student" action, so the roster stays accurate.
        await this.groupsService.markMembershipRemoved(
          membership,
          `Boshqa filialga berildi: ${dto.branchName}`,
          currentUser,
        );
      }
    }

    const record = this.transferRepo.create({
      direction: dto.direction,
      branchName: dto.branchName,
      groupStudentId,
      date: dto.date,
      note: dto.note ?? null,
      teacherId: currentUser.id,
    });
    const saved = await this.transferRepo.save(record);
    const transfer = await this.findOneOrFail(saved.id, currentUser);
    return { transfer };
  }

  async findMine(currentUser: AuthenticatedUser): Promise<StudentTransferDto[]> {
    const rows = await this.transferRepo.find({
      where: { teacherId: currentUser.id },
      relations: ['groupStudent', 'groupStudent.student', 'groupStudent.group'],
      order: { date: 'DESC' },
    });
    return rows.map((row) => this.toDto(row));
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const record = await this.transferRepo.findOne({ where: { id } });
    if (!record || record.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.transfer_not_found'));
    }
    await this.transferRepo.remove(record);
  }

  /** Count of students transferred in the given direction since a given moment - used by StatsService. */
  async countTransfersSince(currentUser: AuthenticatedUser, since: Date, direction: TransferDirection): Promise<number> {
    return this.transferRepo
      .createQueryBuilder('t')
      .where('t.teacherId = :teacherId', { teacherId: currentUser.id })
      .andWhere('t.direction = :direction', { direction })
      .andWhere('t.date >= :since', { since: since.toISOString().slice(0, 10) })
      .getCount();
  }

  private async findOneOrFail(id: string, currentUser: AuthenticatedUser): Promise<StudentTransferDto> {
    const row = await this.transferRepo.findOne({
      where: { id, teacherId: currentUser.id },
      relations: ['groupStudent', 'groupStudent.student', 'groupStudent.group'],
    });
    if (!row) {
      throw new NotFoundException(this.i18n.t('messages.transfer_not_found'));
    }
    return this.toDto(row);
  }

  private toDto(row: StudentTransfer): StudentTransferDto {
    return {
      id: row.id,
      teacherId: row.teacherId,
      direction: row.direction,
      branchName: row.branchName,
      date: row.date,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
      groupStudentId: row.groupStudentId,
      student: {
        id: row.groupStudent.student.id,
        fullName: row.groupStudent.student.fullName,
        phone: row.groupStudent.student.phone,
      },
      group: {
        id: row.groupStudent.group.id,
        name: row.groupStudent.group.name,
        category: row.groupStudent.group.category,
        startDate: row.groupStudent.group.startDate,
        endDate: row.groupStudent.group.endDate,
        totalAmount: Number(row.groupStudent.group.totalAmount),
      },
    };
  }
}
