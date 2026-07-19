import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { FindGroupsQueryDto } from './dto/find-groups-query.dto';
import { AddStudentDto } from './dto/add-student.dto';
import { RemoveStudentDto } from './dto/remove-student.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateStudentInfoDto } from './dto/update-student-info.dto';

@ApiTags('groups')
@ApiBearerAuth()
@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @Roles(Role.TEACHER)
  create(@Body() dto: CreateGroupDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.create(dto, currentUser);
  }

  @Get()
  @Roles(Role.TEACHER)
  findAll(@Query() query: FindGroupsQueryDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.findAllScoped(query, currentUser);
  }

  @Get('my')
  @Roles(Role.TEACHER, Role.STUDENT)
  findMy(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.findMyGroups(currentUser);
  }

  /** Every distinct student already enrolled in one of the teacher's groups - lets the "add student" form offer an existing student instead of always creating a new one. */
  @Get('students')
  @Roles(Role.TEACHER)
  listMyStudents(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.listMyStudents(currentUser);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.findOneScoped(id, currentUser);
  }

  @Patch(':id')
  @Roles(Role.TEACHER)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGroupDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.groupsService.update(id, dto, currentUser);
  }

  @Delete(':id')
  @Roles(Role.TEACHER)
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.remove(id, currentUser);
  }

  @Patch(':id/finish')
  @Roles(Role.TEACHER)
  finish(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.groupsService.finish(id, currentUser);
  }

  @Post(':id/students')
  @Roles(Role.TEACHER)
  addStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddStudentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.groupsService.addStudent(id, dto, currentUser);
  }

  @Delete(':id/students/:studentId')
  @Roles(Role.TEACHER)
  removeStudent(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Body() dto: RemoveStudentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.groupsService.removeStudent(id, studentId, dto, currentUser);
  }

  @Patch(':id/students/:studentId')
  @Roles(Role.TEACHER)
  updateStudentInfo(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Body() dto: UpdateStudentInfoDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.groupsService.updateStudentInfo(id, studentId, dto, currentUser);
  }

  @Patch(':id/students/:studentId/reset-password')
  @Roles(Role.TEACHER)
  resetStudentPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @Body() dto: ResetPasswordDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.groupsService.resetStudentPassword(id, studentId, dto.newPassword, currentUser);
  }

  @Get(':id/students/:studentId/password')
  @Roles(Role.TEACHER)
  async getStudentPassword(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('studentId', ParseUUIDPipe) studentId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    const password = await this.groupsService.getStudentPassword(id, studentId, currentUser);
    return { password };
  }
}
