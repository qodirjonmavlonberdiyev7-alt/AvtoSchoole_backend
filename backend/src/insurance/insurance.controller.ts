import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { InsuranceService } from './insurance.service';
import { CreateInsuranceDto } from './dto/create-insurance.dto';
import { UpdateInsuranceDto } from './dto/update-insurance.dto';

@ApiTags('insurance')
@ApiBearerAuth()
@Controller('insurance')
export class InsuranceController {
  constructor(private readonly insuranceService: InsuranceService) {}

  @Post()
  @Roles(Role.TEACHER)
  create(@Body() dto: CreateInsuranceDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.insuranceService.create(dto, currentUser);
  }

  @Get('my')
  @Roles(Role.TEACHER)
  findMine(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.insuranceService.findMine(currentUser);
  }

  @Patch(':id')
  @Roles(Role.TEACHER)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateInsuranceDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.insuranceService.update(id, dto, currentUser);
  }

  @Delete(':id')
  @Roles(Role.TEACHER)
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.insuranceService.remove(id, currentUser);
  }
}
