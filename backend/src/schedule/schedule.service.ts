import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { I18nService } from 'nestjs-i18n';
import { Role } from '@avtoschoole/shared';
import { GroupsService } from '../groups/groups.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { ScheduleEntry } from './entities/schedule-entry.entity';
import { CreateScheduleEntryDto } from './dto/create-schedule-entry.dto';
import { UpdateScheduleEntryDto } from './dto/update-schedule-entry.dto';

@Injectable()
export class ScheduleService {
  constructor(
    @InjectRepository(ScheduleEntry) private readonly scheduleRepo: Repository<ScheduleEntry>,
    private readonly groupsService: GroupsService,
    private readonly i18n: I18nService,
  ) {}

  async addEntry(dto: CreateScheduleEntryDto, currentUser: AuthenticatedUser): Promise<ScheduleEntry> {
    const entry = this.scheduleRepo.create({ teacherId: currentUser.id, ...dto });
    return this.scheduleRepo.save(entry);
  }

  /**
   * One shared schedule per teacher, shown identically across all of their groups. A teacher sees
   * their own; a student sees the schedule of whichever teacher(s) run the group(s) they're
   * actively enrolled in (normally just one, but not assumed).
   */
  async listMine(currentUser: AuthenticatedUser): Promise<ScheduleEntry[]> {
    // Belt-and-suspenders: also sweep on read, so a fresh view is never stale even if the nightly
    // cron below hasn't run yet (e.g. right after a dev restart).
    await this.purgePastWeeks();

    const teacherIds =
      currentUser.role === Role.TEACHER
        ? [currentUser.id]
        : [...new Set((await this.groupsService.findMyGroups(currentUser)).map((g) => g.teacherId))];

    if (teacherIds.length === 0) {
      return [];
    }
    return this.scheduleRepo.find({
      where: { teacherId: In(teacherIds) },
      order: { date: 'ASC', startTime: 'ASC' },
    });
  }

  /**
   * The lesson schedule is a live weekly plan, not a permanent record - once a week is over its
   * entries have no further use, so they're deleted rather than left to accumulate forever.
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async purgePastWeeks(): Promise<void> {
    await this.scheduleRepo.delete({ date: LessThan(currentWeekStart()) });
  }

  async updateEntry(
    entryId: string,
    dto: UpdateScheduleEntryDto,
    currentUser: AuthenticatedUser,
  ): Promise<ScheduleEntry> {
    const entry = await this.scheduleRepo.findOne({ where: { id: entryId, teacherId: currentUser.id } });
    if (!entry) {
      throw new NotFoundException(this.i18n.t('messages.schedule_entry_not_found'));
    }
    Object.assign(entry, dto);
    return this.scheduleRepo.save(entry);
  }

  async removeEntry(entryId: string, currentUser: AuthenticatedUser): Promise<void> {
    const entry = await this.scheduleRepo.findOne({ where: { id: entryId, teacherId: currentUser.id } });
    if (!entry) {
      throw new NotFoundException(this.i18n.t('messages.schedule_entry_not_found'));
    }
    await this.scheduleRepo.remove(entry);
  }
}

/** Monday of the current week, as a 'YYYY-MM-DD' string. */
function currentWeekStart(): string {
  const now = new Date();
  const daysSinceMonday = (now.getDay() + 6) % 7; // getDay(): 0=Sun..6=Sat -> 0=Mon..6=Sun
  const monday = new Date(now);
  monday.setDate(now.getDate() - daysSinceMonday);
  return monday.toISOString().slice(0, 10);
}
