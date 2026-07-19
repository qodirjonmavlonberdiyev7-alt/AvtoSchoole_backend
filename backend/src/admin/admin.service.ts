import { Injectable, NotFoundException } from '@nestjs/common';
import { I18nService } from 'nestjs-i18n';
import { AdminStatsDto, LoginResponseDto, PeriodCounts, Role, UserDto } from '@avtoschoole/shared';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { AuthService } from '../auth/auth.service';
import { AuditLogService } from '../audit-log/audit-log.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { getPeriodStarts, type PeriodStarts } from '../common/utils/period-starts';
import { CreateTeacherDto } from './dto/create-teacher.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly auditLogService: AuditLogService,
    private readonly i18n: I18nService,
  ) {}

  async createTeacher(dto: CreateTeacherDto, currentUser: AuthenticatedUser): Promise<UserDto> {
    const teacher = await this.usersService.createTeacher(dto.fullName, dto.phone, dto.password, currentUser.id);
    await this.auditLogService.log(currentUser.id, 'admin.teacher.create', 'user', teacher.id);
    return this.usersService.toDto(teacher);
  }

  async listTeachers(): Promise<UserDto[]> {
    const teachers = await this.usersService.listByRole(Role.TEACHER);
    return teachers.map((teacher) => this.usersService.toDto(teacher));
  }

  async getTeacherPassword(teacherId: string): Promise<string | null> {
    await this.getTeacherOrFail(teacherId);
    return this.usersService.getPlainPassword(teacherId);
  }

  async setTeacherPassword(teacherId: string, newPassword: string, currentUser: AuthenticatedUser): Promise<void> {
    await this.getTeacherOrFail(teacherId);
    await this.usersService.resetPassword(teacherId, newPassword);
    await this.auditLogService.log(currentUser.id, 'admin.teacher.password_reset', 'user', teacherId);
  }

  async setTeacherActive(teacherId: string, isActive: boolean, currentUser: AuthenticatedUser): Promise<UserDto> {
    await this.getTeacherOrFail(teacherId);
    const updated = await this.usersService.setActive(teacherId, isActive);
    await this.auditLogService.log(
      currentUser.id,
      isActive ? 'admin.teacher.activate' : 'admin.teacher.deactivate',
      'user',
      teacherId,
    );
    return this.usersService.toDto(updated);
  }

  /** Issues the superadmin a real, fully-functional session as the given teacher. */
  async impersonateTeacher(teacherId: string, currentUser: AuthenticatedUser): Promise<LoginResponseDto> {
    const teacher = await this.getTeacherOrFail(teacherId);
    await this.auditLogService.log(currentUser.id, 'admin.teacher.impersonate', 'user', teacherId);
    return this.authService.impersonate(teacher);
  }

  async getStats(): Promise<AdminStatsDto> {
    const periods = getPeriodStarts();
    const [totalTeachers, totalStudents, newTeachers, newStudents] = await Promise.all([
      this.usersService.countByRole(Role.TEACHER),
      this.usersService.countByRole(Role.STUDENT),
      this.countForEachPeriod(periods, Role.TEACHER),
      this.countForEachPeriod(periods, Role.STUDENT),
    ]);
    return { totalTeachers, totalStudents, newTeachers, newStudents };
  }

  private async countForEachPeriod(periods: PeriodStarts, role: Role): Promise<PeriodCounts> {
    const [day, week, month, year] = await Promise.all([
      this.usersService.countByRoleSince(role, periods.day),
      this.usersService.countByRoleSince(role, periods.week),
      this.usersService.countByRoleSince(role, periods.month),
      this.usersService.countByRoleSince(role, periods.year),
    ]);
    return { day, week, month, year };
  }

  private async getTeacherOrFail(teacherId: string): Promise<User> {
    const teacher = await this.usersService.findById(teacherId);
    if (!teacher || teacher.role !== Role.TEACHER) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    return teacher;
  }
}
