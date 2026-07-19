import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Report } from './entities/report.entity';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { REPORTS_UPLOAD_DIR } from './reports.constants';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Report) private readonly reportRepo: Repository<Report>,
    private readonly i18n: I18nService,
  ) {}

  async create(dto: CreateReportDto, files: Express.Multer.File[], currentUser: AuthenticatedUser): Promise<Report> {
    const record = this.reportRepo.create({
      date: dto.date,
      note: dto.note ?? null,
      images: files.map((file) => file.filename),
      teacherId: currentUser.id,
    });
    return this.reportRepo.save(record);
  }

  async findMine(currentUser: AuthenticatedUser): Promise<Report[]> {
    return this.reportRepo.find({ where: { teacherId: currentUser.id }, order: { date: 'DESC', createdAt: 'DESC' } });
  }

  async update(
    id: string,
    dto: UpdateReportDto,
    files: Express.Multer.File[],
    currentUser: AuthenticatedUser,
  ): Promise<Report> {
    const record = await this.getOwnedOrFail(id, currentUser);

    if (dto.date !== undefined) {
      record.date = dto.date;
    }
    if (dto.note !== undefined) {
      record.note = dto.note;
    }

    const toRemove = dto.removeImages ? (JSON.parse(dto.removeImages) as string[]) : [];
    const remaining = record.images.filter((filename) => !toRemove.includes(filename));
    await Promise.all(toRemove.map((filename) => this.deleteImageFile(filename)));

    record.images = [...remaining, ...files.map((file) => file.filename)];

    return this.reportRepo.save(record);
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const record = await this.getOwnedOrFail(id, currentUser);
    await Promise.all(record.images.map((filename) => this.deleteImageFile(filename)));
    await this.reportRepo.remove(record);
  }

  private async getOwnedOrFail(id: string, currentUser: AuthenticatedUser): Promise<Report> {
    const record = await this.reportRepo.findOne({ where: { id } });
    if (!record || record.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.report_not_found'));
    }
    return record;
  }

  private async deleteImageFile(filename: string): Promise<void> {
    await fs.unlink(path.join(REPORTS_UPLOAD_DIR, filename)).catch(() => undefined);
  }
}
