import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Notification } from './entities/notification.entity';
import { Group } from '../groups/entities/group.entity';
import { GroupStudent } from '../groups/entities/group-student.entity';
import { PaymentTransaction } from '../billing/entities/payment-transaction.entity';
import { Insurance } from '../insurance/entities/insurance.entity';
import { User } from '../users/entities/user.entity';
import { NotificationsService } from './notifications.service';
import { RemindersService } from './reminders.service';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, Group, GroupStudent, PaymentTransaction, Insurance, User]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, RemindersService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
