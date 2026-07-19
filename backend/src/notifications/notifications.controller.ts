import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { NotificationsService } from './notifications.service';
import { RemindersService } from './reminders.service';
import { FindNotificationsQueryDto } from './dto/find-notifications-query.dto';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly remindersService: RemindersService,
  ) {}

  @Get('my')
  findMy(@Query() query: FindNotificationsQueryDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.notificationsService.findMy(query, currentUser);
  }

  @Get('my/unread-count')
  countUnread(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.notificationsService.countUnread(currentUser);
  }

  @Patch(':id/read')
  markRead(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.notificationsService.markRead(id, currentUser);
  }

  @Patch('read-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  markAllRead(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.notificationsService.markAllRead(currentUser);
  }

  @Post('generate-reminders')
  @Roles(Role.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  generateReminders() {
    return this.remindersService.generateAllReminders(true);
  }
}
