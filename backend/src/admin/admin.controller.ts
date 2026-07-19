import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { AdminService } from './admin.service';
import { CreateTeacherDto } from './dto/create-teacher.dto';
import { SetTeacherPasswordDto } from './dto/set-teacher-password.dto';
import { SetTeacherActiveDto } from './dto/set-teacher-active.dto';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
@Roles(Role.SUPERADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('teachers')
  createTeacher(@Body() dto: CreateTeacherDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.adminService.createTeacher(dto, currentUser);
  }

  @Get('teachers')
  listTeachers() {
    return this.adminService.listTeachers();
  }

  @Get('teachers/:id/password')
  async getTeacherPassword(@Param('id', ParseUUIDPipe) id: string) {
    const password = await this.adminService.getTeacherPassword(id);
    return { password };
  }

  @Patch('teachers/:id/password')
  setTeacherPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetTeacherPasswordDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.adminService.setTeacherPassword(id, dto.newPassword, currentUser);
  }

  @Patch('teachers/:id/active')
  setTeacherActive(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetTeacherActiveDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.adminService.setTeacherActive(id, dto.isActive, currentUser);
  }

  @Post('teachers/:id/impersonate')
  impersonateTeacher(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.adminService.impersonateTeacher(id, currentUser);
  }

  @Get('stats')
  getStats() {
    return this.adminService.getStats();
  }
}
