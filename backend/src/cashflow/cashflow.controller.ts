import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CashflowService } from './cashflow.service';
import { CreateCashflowEntryDto } from './dto/create-cashflow-entry.dto';
import { UpdateCashflowEntryDto } from './dto/update-cashflow-entry.dto';

@ApiTags('cashflow')
@ApiBearerAuth()
@Controller('cashflow')
@Roles(Role.TEACHER)
export class CashflowController {
  constructor(private readonly cashflowService: CashflowService) {}

  @Post()
  create(@Body() dto: CreateCashflowEntryDto, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.cashflowService.create(dto, currentUser);
  }

  @Get('my')
  findMine(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.cashflowService.findMine(currentUser);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCashflowEntryDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.cashflowService.update(id, dto, currentUser);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.cashflowService.remove(id, currentUser);
  }
}
