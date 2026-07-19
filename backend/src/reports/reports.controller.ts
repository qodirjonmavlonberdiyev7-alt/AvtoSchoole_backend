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
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { REPORTS_UPLOAD_DIR } from './reports.constants';

const IMAGE_MIME_TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;
const MAX_IMAGES = 10;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

/** Shared multer config for both create and update - random filenames so uploads can't be enumerated or clash. */
const imagesInterceptor = () =>
  FilesInterceptor('images', MAX_IMAGES, {
    storage: diskStorage({
      destination: REPORTS_UPLOAD_DIR,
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

@ApiTags('reports')
@ApiBearerAuth()
@Controller('reports')
@Roles(Role.TEACHER)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(imagesInterceptor())
  create(
    @Body() dto: CreateReportDto,
    @UploadedFiles() images: Express.Multer.File[],
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.reportsService.create(dto, images ?? [], currentUser);
  }

  @Get('my')
  findMine(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.reportsService.findMine(currentUser);
  }

  @Patch(':id')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(imagesInterceptor())
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportDto,
    @UploadedFiles() images: Express.Multer.File[],
    @CurrentUser() currentUser: AuthenticatedUser,
  ) {
    return this.reportsService.update(id, dto, images ?? [], currentUser);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() currentUser: AuthenticatedUser) {
    return this.reportsService.remove(id, currentUser);
  }
}
