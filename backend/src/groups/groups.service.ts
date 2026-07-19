import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { GroupMembershipStatus, GroupStatus, Role, UserDto } from '@avtoschoole/shared';
import { PaginatedResult } from '../common/dto/pagination-query.dto';
import { UsersService } from '../users/users.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Group } from './entities/group.entity';
import { GroupStudent } from './entities/group-student.entity';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { FindGroupsQueryDto } from './dto/find-groups-query.dto';
import { AddStudentDto } from './dto/add-student.dto';
import { RemoveStudentDto } from './dto/remove-student.dto';
import { UpdateStudentInfoDto } from './dto/update-student-info.dto';

@Injectable()
export class GroupsService {
  constructor(
    @InjectRepository(Group) private readonly groupRepo: Repository<Group>,
    @InjectRepository(GroupStudent) private readonly memberRepo: Repository<GroupStudent>,
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
    private readonly i18n: I18nService,
  ) {}

  async create(dto: CreateGroupDto, currentUser: AuthenticatedUser): Promise<Group> {
    const group = this.groupRepo.create({
      name: dto.name,
      category: dto.category,
      totalAmount: dto.totalAmount,
      teacherId: currentUser.id,
      startDate: dto.startDate,
      endDate: dto.endDate,
      telegramLink: dto.telegramLink ?? null,
      instagramLink: dto.instagramLink ?? null,
      status: GroupStatus.ACTIVE,
    });
    const saved = await this.groupRepo.save(group);
    await this.auditLogService.log(currentUser.id, 'group.create', 'group', saved.id);
    return saved;
  }

  async findAllScoped(query: FindGroupsQueryDto, currentUser: AuthenticatedUser): Promise<PaginatedResult<Group>> {
    const qb = this.groupRepo
      .createQueryBuilder('group')
      .leftJoinAndSelect('group.teacher', 'teacher')
      .where('group.teacherId = :teacherId', { teacherId: currentUser.id });

    if (query.status) {
      qb.andWhere('group.status = :status', { status: query.status });
    }

    qb.orderBy('group.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const [items, total] = await qb.getManyAndCount();
    return { items, total, page: query.page, limit: query.limit };
  }

  async findMyGroups(currentUser: AuthenticatedUser): Promise<Group[]> {
    if (currentUser.role === Role.TEACHER) {
      return this.groupRepo.find({ where: { teacherId: currentUser.id }, order: { createdAt: 'DESC' } });
    }
    if (currentUser.role === Role.STUDENT) {
      const memberships = await this.memberRepo.find({
        where: { studentId: currentUser.id, status: GroupMembershipStatus.ACTIVE },
        relations: ['group', 'group.teacher'],
      });
      return memberships.map((m) => m.group);
    }
    return [];
  }

  /** Every distinct student already enrolled in one of the teacher's groups (for the "add existing student" picker). */
  async listMyStudents(currentUser: AuthenticatedUser): Promise<UserDto[]> {
    const rows = await this.memberRepo
      .createQueryBuilder('gs')
      .innerJoin('gs.group', 'group')
      .innerJoinAndSelect('gs.student', 'student')
      .where('group.teacherId = :teacherId', { teacherId: currentUser.id })
      .getMany();

    const seen = new Map<string, GroupStudent>();
    for (const row of rows) {
      if (!seen.has(row.studentId)) {
        seen.set(row.studentId, row);
      }
    }
    return Array.from(seen.values()).map((row) => this.usersService.toDto(row.student));
  }

  async findOneScoped(id: string, currentUser: AuthenticatedUser): Promise<Group> {
    const group = await this.groupRepo.findOne({
      where: { id },
      relations: ['teacher', 'members', 'members.student'],
    });
    if (!group || !(await this.canAccess(group, currentUser))) {
      throw new NotFoundException(this.i18n.t('messages.group_not_found'));
    }
    return group;
  }

  async update(id: string, dto: UpdateGroupDto, currentUser: AuthenticatedUser): Promise<Group> {
    const group = await this.getManageableGroupOrFail(id, currentUser);
    if (dto.name) {
      group.name = dto.name;
    }
    if (dto.category) {
      group.category = dto.category;
    }
    if (dto.totalAmount !== undefined) {
      group.totalAmount = dto.totalAmount;
    }
    if (dto.startDate) {
      group.startDate = dto.startDate;
    }
    if (dto.endDate) {
      group.endDate = dto.endDate;
    }
    if (dto.telegramLink !== undefined) {
      group.telegramLink = dto.telegramLink || null;
    }
    if (dto.instagramLink !== undefined) {
      group.instagramLink = dto.instagramLink || null;
    }
    return this.groupRepo.save(group);
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const group = await this.getManageableGroupOrFail(id, currentUser);
    await this.auditLogService.log(currentUser.id, 'group.delete', 'group', group.id);
    await this.groupRepo.remove(group);
  }

  async finish(id: string, currentUser: AuthenticatedUser): Promise<Group> {
    const group = await this.getManageableGroupOrFail(id, currentUser);
    group.status = GroupStatus.FINISHED;
    group.endDate = new Date().toISOString().slice(0, 10);
    const saved = await this.groupRepo.save(group);
    await this.auditLogService.log(currentUser.id, 'group.finish', 'group', group.id);
    return saved;
  }

  async addStudent(groupId: string, dto: AddStudentDto, currentUser: AuthenticatedUser): Promise<{ member: GroupStudent }> {
    const group = await this.getManageableGroupOrFail(groupId, currentUser);

    let studentId: string;

    if (dto.studentId) {
      const student = await this.usersService.findById(dto.studentId);
      if (!student || student.role !== Role.STUDENT) {
        throw new NotFoundException(this.i18n.t('messages.user_not_found'));
      }
      studentId = student.id;
    } else {
      if (!dto.fullName || !dto.phone || !dto.password) {
        throw new BadRequestException(this.i18n.t('messages.student_details_required'));
      }
      const created = await this.usersService.createStudentDirect(dto.fullName, dto.phone, dto.password, currentUser.id);
      studentId = created.id;
    }

    const existing = await this.memberRepo.findOne({
      where: { groupId, studentId, status: GroupMembershipStatus.ACTIVE },
    });
    if (existing) {
      throw new BadRequestException(this.i18n.t('messages.already_in_group'));
    }

    const member = this.memberRepo.create({
      groupId,
      studentId,
      status: GroupMembershipStatus.ACTIVE,
      totalAmount: group.totalAmount,
    });
    const saved = await this.memberRepo.save(member);
    await this.auditLogService.log(currentUser.id, 'group.student.add', 'group', groupId, { studentId });
    return { member: saved };
  }

  async removeStudent(
    groupId: string,
    studentId: string,
    dto: RemoveStudentDto,
    currentUser: AuthenticatedUser,
  ): Promise<GroupStudent> {
    await this.getManageableGroupOrFail(groupId, currentUser);

    const membership = await this.memberRepo.findOne({
      where: { groupId, studentId, status: GroupMembershipStatus.ACTIVE },
    });
    if (!membership) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }

    membership.status = GroupMembershipStatus.REMOVED;
    membership.removedAt = new Date();
    membership.removedReason = dto.reason ?? null;
    const saved = await this.memberRepo.save(membership);
    await this.auditLogService.log(currentUser.id, 'group.student.remove', 'group', groupId, {
      studentId,
      reason: dto.reason,
    });
    return saved;
  }

  /**
   * Marks an already-fetched-and-ownership-checked membership as removed (e.g. the student was
   * given to another branch) - skips the redundant ownership re-check that removeStudent() does,
   * since the caller (TransfersService) already validated it via getGroupStudentOrFail. A no-op
   * if the membership isn't currently active, so it never clobbers an earlier removal reason.
   */
  async markMembershipRemoved(
    membership: GroupStudent,
    reason: string | null,
    currentUser: AuthenticatedUser,
  ): Promise<GroupStudent> {
    if (membership.status !== GroupMembershipStatus.ACTIVE) {
      return membership;
    }
    membership.status = GroupMembershipStatus.REMOVED;
    membership.removedAt = new Date();
    membership.removedReason = reason;
    const saved = await this.memberRepo.save(membership);
    await this.auditLogService.log(currentUser.id, 'group.student.remove', 'group', membership.groupId, {
      studentId: membership.studentId,
      reason,
    });
    return saved;
  }

  /** Lets the teacher set a new, teacher-chosen password for a student who lost theirs. */
  async resetStudentPassword(
    groupId: string,
    studentId: string,
    newPassword: string,
    currentUser: AuthenticatedUser,
  ): Promise<void> {
    await this.getManageableGroupOrFail(groupId, currentUser);

    const isMember = await this.isActiveMember(groupId, studentId);
    if (!isMember) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }

    await this.usersService.resetPassword(studentId, newPassword);
    await this.auditLogService.log(currentUser.id, 'user.password_reset', 'user', studentId);
  }

  /** Lets the teacher fix a student's name/phone (e.g. a typo made when enrolling them). */
  async updateStudentInfo(
    groupId: string,
    studentId: string,
    dto: UpdateStudentInfoDto,
    currentUser: AuthenticatedUser,
  ): Promise<UserDto> {
    await this.getManageableGroupOrFail(groupId, currentUser);

    const isMember = await this.isActiveMember(groupId, studentId);
    if (!isMember) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }

    const updated = await this.usersService.updateProfile(studentId, dto.fullName, dto.phone);
    await this.auditLogService.log(currentUser.id, 'user.info_update', 'user', studentId, {
      fullName: dto.fullName,
      phone: dto.phone,
    });
    return this.usersService.toDto(updated);
  }

  /** Lets the teacher look up a student's current password (e.g. before deciding whether to change it). */
  async getStudentPassword(groupId: string, studentId: string, currentUser: AuthenticatedUser): Promise<string | null> {
    await this.getManageableGroupOrFail(groupId, currentUser);

    const isMember = await this.isActiveMember(groupId, studentId);
    if (!isMember) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }

    return this.usersService.getPlainPassword(studentId);
  }

  /** Used by the billing/schedule modules to verify a teacher owns the group they're acting on. */
  async getGroupForTeacherOrFail(groupId: string, currentUser: AuthenticatedUser): Promise<Group> {
    const group = await this.groupRepo.findOne({ where: { id: groupId } });
    if (!group) {
      throw new NotFoundException(this.i18n.t('messages.group_not_found'));
    }
    const allowed = currentUser.role === Role.TEACHER && group.teacherId === currentUser.id;
    if (!allowed) {
      throw new ForbiddenException(this.i18n.t('messages.forbidden'));
    }
    return group;
  }

  async isActiveMember(groupId: string, studentId: string): Promise<boolean> {
    const membership = await this.memberRepo.findOne({
      where: { groupId, studentId, status: GroupMembershipStatus.ACTIVE },
    });
    return !!membership;
  }

  async listActiveMemberIds(groupId: string): Promise<string[]> {
    const members = await this.memberRepo.find({
      where: { groupId, status: GroupMembershipStatus.ACTIVE },
    });
    return members.map((m) => m.studentId);
  }

  /** Validates a group-enrollment record belongs to one of the current teacher's groups and returns it with student+group loaded - used by TransfersService to link a transfer to a real student/group. */
  async getGroupStudentOrFail(groupStudentId: string, currentUser: AuthenticatedUser): Promise<GroupStudent> {
    const member = await this.memberRepo.findOne({
      where: { id: groupStudentId },
      relations: ['student', 'group'],
    });
    if (!member || member.group.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.enrollment_not_found'));
    }
    return member;
  }

  /** Count of group enrollments (joinedAt) since a given moment, across all the teacher's groups - used by StatsService. */
  async countEnrollmentsSince(currentUser: AuthenticatedUser, since: Date): Promise<number> {
    return this.memberRepo
      .createQueryBuilder('gs')
      .innerJoin('gs.group', 'group')
      .where('group.teacherId = :teacherId', { teacherId: currentUser.id })
      .andWhere('gs.joinedAt >= :since', { since })
      .getCount();
  }

  private async canAccess(group: Group, currentUser: AuthenticatedUser): Promise<boolean> {
    if (currentUser.role === Role.TEACHER) return group.teacherId === currentUser.id;
    if (currentUser.role === Role.STUDENT) return this.isActiveMember(group.id, currentUser.id);
    return false;
  }

  private async getManageableGroupOrFail(id: string, currentUser: AuthenticatedUser): Promise<Group> {
    const group = await this.groupRepo.findOne({ where: { id } });
    const canManage = currentUser.role === Role.TEACHER && group?.teacherId === currentUser.id;
    if (!group || !canManage) {
      throw new NotFoundException(this.i18n.t('messages.group_not_found'));
    }
    return group;
  }
}
