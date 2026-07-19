import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import { Role } from '@avtoschoole/shared';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { NotesService } from './notes.service';
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { NOTES_UPLOAD_DIR } from './notes.constants';

const IMAGE_MIME_TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;
const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

const imagesInterceptor = () =>
  FilesInterceptor('images', MAX_IMAGES, {
    storage: diskStorage({
      destination: NOTES_UPLOAD_DIR,
      filename: (_req, file, callback) => callback(null, `${randomUUID()}${extname(file.originalname)}`),
    }),
    limits: { fileSize: MAX_FILE_SIZE },
    fileFilter: (_req, file, callback) => {
      if (!IMAGE_MIME_TYPES.test(file.mimetype)) {
        callback(new BadRequestException('Only image files are allowed'), false);
        return;
      }
      callback(null, true);
    },
  });

@ApiTags('notes')
@ApiBearerAuth()
@Controller('notes')
@Roles(Role.TEACHER)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(imagesInterceptor())
  create(
    @Body() dto: CreateNoteDto,
    @UploadedFiles() images: Express.Multer.File[],
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.notesService.create(dto, images ?? [], currentUser);
  }

  @Get('my')
  findMine(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.notesService.findMine(currentUser);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(imagesInterceptor())
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateNoteDto,
    @UploadedFiles() images: Express.Multer.File[],
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.notesService.update(id, dto, images ?? [], currentUser);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.notesService.remove(id, currentUser);
  }
}
