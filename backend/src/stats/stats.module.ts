import { Module } from '@nestjs/common';
import { GroupsModule } from '../groups/groups.module';
import { BillingModule } from '../billing/billing.module';
import { TransfersModule } from '../transfers/transfers.module';
import { CashflowModule } from '../cashflow/cashflow.module';
import { StatsService } from './stats.service';
import { StatsController } from './stats.controller';

@Module({
  imports: [GroupsModule, BillingModule, TransfersModule, CashflowModule],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
