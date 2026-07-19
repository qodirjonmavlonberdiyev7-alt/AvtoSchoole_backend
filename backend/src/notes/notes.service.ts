import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { I18nService } from 'nestjs-i18n';
import * as fs from 'fs/promises';
import * as path from 'path';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { Note } from './entities/note.entity';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NOTES_UPLOAD_DIR } from './notes.constants';

@Injectable()
export class NotesService {
  constructor(
    @InjectRepository(Note) private readonly noteRepo: Repository<Note>,
    private readonly i18n: I18nService,
  ) {}

  async create(dto: CreateNoteDto, files: Express.Multer.File[], currentUser: AuthenticatedUser): Promise<Note> {
    const record = this.noteRepo.create({
      title: dto.title ?? null,
      content: dto.content,
      images: files.map((file) => file.filename),
      teacherId: currentUser.id,
    });
    return this.noteRepo.save(record);
  }

  async findMine(currentUser: AuthenticatedUser): Promise<Note[]> {
    return this.noteRepo.find({ where: { teacherId: currentUser.id }, order: { updatedAt: 'DESC' } });
  }

  async update(id: string, dto: UpdateNoteDto, files: Express.Multer.File[], currentUser: AuthenticatedUser): Promise<Note> {
    const record = await this.getOwnedOrFail(id, currentUser);

    if (dto.title !== undefined) {
      record.title = dto.title;
    }
    if (dto.content !== undefined) {
      record.content = dto.content;
    }

    const toRemove = dto.removeImages ? (JSON.parse(dto.removeImages) as string[]) : [];
    const remaining = record.images.filter((filename) => !toRemove.includes(filename));
    await Promise.all(toRemove.map((filename) => this.deleteImageFile(filename)));

    record.images = [...remaining, ...files.map((file) => file.filename)];

    return this.noteRepo.save(record);
  }

  async remove(id: string, currentUser: AuthenticatedUser): Promise<void> {
    const record = await this.getOwnedOrFail(id, currentUser);
    await Promise.all(record.images.map((filename) => this.deleteImageFile(filename)));
    await this.noteRepo.remove(record);
  }

  private async getOwnedOrFail(id: string, currentUser: AuthenticatedUser): Promise<Note> {
    const record = await this.noteRepo.findOne({ where: { id } });
    if (!record || record.teacherId !== currentUser.id) {
      throw new NotFoundException(this.i18n.t('messages.note_not_found'));
    }
    return record;
  }

  private async deleteImageFile(filename: string): Promise<void> {
    await fs.unlink(path.join(NOTES_UPLOAD_DIR, filename)).catch(() => undefined);
  }
}
