import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule as CronModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AcceptLanguageResolver, HeaderResolver, I18nModule } from 'nestjs-i18n';
import * as path from 'path';
import configuration from './config/configuration';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { GroupsModule } from './groups/groups.module';
import { BillingModule } from './billing/billing.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { ScheduleModule as LessonScheduleModule } from './schedule/schedule.module';
import { InsuranceModule } from './insurance/insurance.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TransfersModule } from './transfers/transfers.module';
import { StatsModule } from './stats/stats.module';
import { CashflowModule } from './cashflow/cashflow.module';
import { ReportsModule } from './reports/reports.module';
import { NotesModule } from './notes/notes.module';
import { AdminModule } from './admin/admin.module';
import { ProfileModule } from './profile/profile.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    CronModule.forRoot(),
    // Global default: 100 req/min per IP. Auth endpoints override this with a much tighter
    // limit (see AuthController) since they're the actual brute-force target.
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    I18nModule.forRootAsync({
      useFactory: () => ({
        fallbackLanguage: 'uz',
        loaderOptions: {
          path: path.join(__dirname, '/i18n/'),
          watch: true,
        },
      }),
      resolvers: [new HeaderResolver(['x-lang']), AcceptLanguageResolver],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.name'),
        entities: [path.join(__dirname, '/**/*.entity{.ts,.js}')],
        synchronize: config.get<string>('env') === 'development',
      }),
    }),
    AuthModule,
    UsersModule,
    GroupsModule,
    BillingModule,
    AuditLogModule,
    LessonScheduleModule,
    InsuranceModule,
    NotificationsModule,
    TransfersModule,
    StatsModule,
    CashflowModule,
    ReportsModule,
    NotesModule,
    AdminModule,
    ProfileModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
