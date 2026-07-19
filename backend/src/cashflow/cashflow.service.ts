import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { CashflowType } from '@avtoschoole/shared';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { CashflowEntry } from './entities/cashflow-entry.entity';
import { CreateCashflowEntryDto } from './dto/create-cashflow-entry.dto';
import { UpdateCashflowEntryDto } from './dto/update-cashflow-entry.dto';

@Injectable()
export class CashflowService {
  constructor(
    @InjectRepository(CashflowEntry) private readonly cashflowRepo: Repository<CashflowEntry>,
    private readonly i18n: I18nService,
  ) {}

  async create(dto: CreateCashflowEntryDto, currentUser: AuthenticatedUser): Promise<CashflowEntry> {
    const record = this.cashflowRepo.create({ ...dto, teacherId: currentUser.id });
    return this.cashflowRepo.save(record);
  }

  async findMine(currentUser: AuthenticatedUser): Promise<CashflowEntry[]> {
    return this.cashflowRepo.find({ where: { teacherId: currentUser.id }, order: { date: 'DESC', createdAt: 'DESC' } });
  }

  async update(id: string, dto: UpdateCashflowEntryDto, currentUser: AuthenticatedUser): Promise<CashflowEntry> {
    const record = await this.getOwnedOrFail(id, currentUser);
    Object.assign(record, dto);
    return this.cashflowRepo.save(record);
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const record = await this.getOwnedOrFail(id, currentUser);
    await this.cashflowRepo.remove(record);
  }

  private async getOwnedOrFail(id: string, currentUser: AuthenticatedUser): Promise<CashflowEntry> {
    const record = await this.cashflowRepo.findOne({ where: { id } });
    if (!record || record.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.cashflow_entry_not_found'));
    }
    return record;
  }

  /** Total income or expense amount since a given moment - used by StatsService. */
  async sumSince(currentUser: AuthenticatedUser, since: Date, type: CashflowType): Promise<number> {
    const result = await this.cashflowRepo
      .createQueryBuilder('c')
      .where('c.teacherId = :teacherId', { teacherId: currentUser.id })
      .andWhere('c.type = :type', { type })
      .andWhere('c.date >= :since', { since: since.toISOString().slice(0, 10) })
      .select('COALESCE(SUM(c.amount), 0)', 'total')
      .getRawOne<{ total: string }>();
    return Number(result?.total ?? 0);
  }
}
