import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentTransaction } from './entities/payment-transaction.entity';
import { GroupStudent } from '../groups/entities/group-student.entity';
import { BillingService } from './billing.service';
import { BillingController } from './billing.controller';
import { GroupsModule } from '../groups/groups.module';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [TypeOrmModule.forFeature([PaymentTransaction, GroupStudent]), GroupsModule, AuditLogModule, NotificationsModule],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
