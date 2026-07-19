import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { ScheduleService } from './schedule.service';
import { CreateScheduleEntryDto } from './dto/create-schedule-entry.dto';
import { UpdateScheduleEntryDto } from './dto/update-schedule-entry.dto';

@ApiTags('schedule')
@ApiBearerAuth()
@Controller('groups/:groupId/schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Post()
  @Roles(Role.TEACHER)
  addEntry(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: CreateScheduleEntryDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.scheduleService.addEntry(groupId, dto, currentUser);
  }

  @Get()
  listForGroup(@Param('groupId', ParseUUIDPipe) groupId: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.scheduleService.listForGroup(groupId, currentUser);
  }

  @Patch(':entryId')
  @Roles(Role.TEACHER)
  updateEntry(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @Body() dto: UpdateScheduleEntryDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.scheduleService.updateEntry(groupId, entryId, dto, currentUser);
  }

  @Delete(':entryId')
  @Roles(Role.TEACHER)
  removeEntry(
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('entryId', ParseUUIDPipe) entryId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.scheduleService.removeEntry(groupId, entryId, currentUser);
  }
}
