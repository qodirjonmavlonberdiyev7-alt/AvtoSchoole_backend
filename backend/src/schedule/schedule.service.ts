import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { I18nService } from 'nestjs-i18n';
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

  async addEntry(
    groupId: string,
    dto: CreateScheduleEntryDto,
    currentUser: AuthenticatedUser,
  ): Promise<ScheduleEntry> {
    await this.groupsService.getGroupForTeacherOrFail(groupId, currentUser);
    const entry = this.scheduleRepo.create({ groupId, ...dto });
    return this.scheduleRepo.save(entry);
  }

  async listForGroup(groupId: string, currentUser: AuthenticatedUser): Promise<ScheduleEntry[]> {
    await this.groupsService.findOneScoped(groupId, currentUser);
    // Belt-and-suspenders: also sweep on read, so a fresh view is never stale even if the nightly
    // cron below hasn't run yet (e.g. right after a dev restart).
    await this.purgePastWeeks();
    return this.scheduleRepo.find({ where: { groupId }, order: { date: 'ASC', startTime: 'ASC' } });
  }

  /**
   * The lesson schedule is a live weekly plan, not a permanent record - once a week is over its
   * entries have no further use, so they're deleted rather than left to accumulate forever.
   * Runs nightly for every group; `listForGroup` also calls this directly so a page load right
   * after the week rolls over never shows stale entries even before the cron next fires.
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async purgePastWeeks(): Promise<void> {
    await this.scheduleRepo.delete({ date: LessThan(currentWeekStart()) });
  }

  async updateEntry(
    groupId: string,
    entryId: string,
    dto: UpdateScheduleEntryDto,
    currentUser: AuthenticatedUser,
  ): Promise<ScheduleEntry> {
    await this.groupsService.getGroupForTeacherOrFail(groupId, currentUser);
    const entry = await this.scheduleRepo.findOne({ where: { id: entryId, groupId } });
    if (!entry) {
      throw new NotFoundException(this.i18n.t('messages.schedule_entry_not_found'));
    }
    Object.assign(entry, dto);
    return this.scheduleRepo.save(entry);
  }

  async removeEntry(groupId: string, entryId: string, currentUser: AuthenticatedUser): Promise<void> {
    await this.groupsService.getGroupForTeacherOrFail(groupId, currentUser);
    const entry = await this.scheduleRepo.findOne({ where: { id: entryId, groupId } });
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
