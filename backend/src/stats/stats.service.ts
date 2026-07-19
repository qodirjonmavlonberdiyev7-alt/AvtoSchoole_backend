import { Injectable } from '@nestjs/common';
import { CashflowType, StatsOverviewDto, TransferDirection } from '@avtoschoole/shared';
import { GroupsService } from '../groups/groups.service';
import { BillingService } from '../billing/billing.service';
import { TransfersService } from '../transfers/transfers.service';
import { CashflowService } from '../cashflow/cashflow.service';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { getPeriodStarts } from '../common/utils/period-starts';

@Injectable()
export class StatsService {
  constructor(
    private readonly groupsService: GroupsService,
    private readonly billingService: BillingService,
    private readonly transfersService: TransfersService,
    private readonly cashflowService: CashflowService,
  ) {}

  async getOverview(currentUser: AuthenticatedUser): Promise<StatsOverviewDto> {
    const periods = getPeriodStarts();

    const [studentsJoined, paymentsTotal, transfersGiven, transfersReceived, cashIncome, cashExpense] =
      await Promise.all([
        this.forEachPeriod(periods, (since) => this.groupsService.countEnrollmentsSince(currentUser, since)),
        this.forEachPeriod(periods, (since) => this.billingService.sumPaymentsSince(currentUser, since)),
        this.forEachPeriod(periods, (since) =>
          this.transfersService.countTransfersSince(currentUser, since, TransferDirection.GIVEN),
        ),
        this.forEachPeriod(periods, (since) =>
          this.transfersService.countTransfersSince(currentUser, since, TransferDirection.RECEIVED),
        ),
        this.forEachPeriod(periods, (since) => this.cashflowService.sumSince(currentUser, since, CashflowType.INCOME)),
        this.forEachPeriod(periods, (since) => this.cashflowService.sumSince(currentUser, since, CashflowType.EXPENSE)),
      ]);

    return { studentsJoined, paymentsTotal, transfersGiven, transfersReceived, cashIncome, cashExpense };
  }

  private async forEachPeriod(
    periods: ReturnType<typeof getPeriodStarts>,
    fn: (since: Date) => Promise<number>,
  ): Promise<{ day: number; week: number; month: number; year: number }> {
    const [day, week, month, year] = await Promise.all([
      fn(periods.day),
      fn(periods.week),
      fn(periods.month),
      fn(periods.year),
    ]);
    return { day, week, month, year };
  }
}
