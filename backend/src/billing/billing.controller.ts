import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { BillingService } from './billing.service';
import { RecordPaymentDto } from './dto/record-payment.dto';

@ApiTags('billing')
@ApiBearerAuth()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @Post(':groupStudentId/payments')
  @Roles(Role.TEACHER)
  recordPayment(
    @Param('groupStudentId', ParseUUIDPipe) groupStudentId: string,
    @Body() dto: RecordPaymentDto,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.billingService.recordPayment(groupStudentId, dto, currentUser);
  }

  @Get('my')
  @Roles(Role.STUDENT)
  getMyLedgers(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.billingService.getMyLedgers(currentUser);
  }

  @Get('group/:groupId')
  @Roles(Role.TEACHER)
  getLedgerForGroup(@Param('groupId', ParseUUIDPipe) groupId: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.billingService.getLedgerForGroup(groupId, currentUser);
  }

  @Get(':groupStudentId')
  getLedger(
    @Param('groupStudentId', ParseUUIDPipe) groupStudentId: string,
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.billingService.getLedger(groupStudentId, currentUser);
  }
}
