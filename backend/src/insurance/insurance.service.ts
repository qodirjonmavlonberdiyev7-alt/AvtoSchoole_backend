import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Insurance } from './entities/insurance.entity';
import { CreateInsuranceDto } from './dto/create-insurance.dto';
import { UpdateInsuranceDto } from './dto/update-insurance.dto';

@Injectable()
export class InsuranceService {
  constructor(
    @InjectRepository(Insurance) private readonly insuranceRepo: Repository<Insurance>,
    private readonly i18n: I18nService,
  ) {}

  async create(dto: CreateInsuranceDto, currentUser: AuthenticatedUser): Promise<Insurance> {
    const record = this.insuranceRepo.create({ ...dto, teacherId: currentUser.id });
    return this.insuranceRepo.save(record);
  }

  async findMine(currentUser: AuthenticatedUser): Promise<Insurance[]> {
    return this.insuranceRepo.find({ where: { teacherId: currentUser.id }, order: { expiresAt: 'ASC' } });
  }

  async update(id: string, dto: UpdateInsuranceDto, currentUser: AuthenticatedUser): Promise<Insurance> {
    const record = await this.getOwnedOrFail(id, currentUser);
    Object.assign(record, dto);
    return this.insuranceRepo.save(record);
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const record = await this.getOwnedOrFail(id, currentUser);
    await this.insuranceRepo.remove(record);
  }

  private async getOwnedOrFail(id: string, currentUser: AuthenticatedUser): Promise<Insurance> {
    const record = await this.insuranceRepo.findOne({ where: { id } });
    if (!record || record.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.insurance_not_found'));
    }
    return record;
  }
}
