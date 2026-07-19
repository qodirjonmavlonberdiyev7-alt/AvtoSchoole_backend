import { BadRequestException, Body, Controller, Get, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { extname } from 'path';
import * as fs from 'fs/promises';
import * as path from 'path';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/types/authenticated-user.type';
import { UsersService } from '../users/users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AVATAR_UPLOAD_DIR } from './profile.constants';

const IMAGE_MIME_TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;
const MAX_FILE_SIZE = 8 * 1024 * 1024;

/** Self-service "my profile" endpoints - available to any authenticated role, always scoped to the caller's own account. */
@ApiTags('profile')
@ApiBearerAuth()
@Controller('profile')
export class ProfileController {
  constructor(private readonly usersService: UsersService) {}

  @Patch()
  async updateProfile(@Body() dto: UpdateProfileDto, @CurrentUser() currentUser: AuthenticatedUser) {
    const user = await this.usersService.updateProfile(currentUser.id, dto.fullName, dto.phone);
    return this.usersService.toDto(user);
  }

  @Get('password')
  async getPassword(@CurrentUser() currentUser: AuthenticatedUser) {
    const password = await this.usersService.getPlainPassword(currentUser.id);
    return { password };
  }

  @Patch('password')
  async changePassword(@Body() dto: ChangePasswordDto, @CurrentUser() currentUser: AuthenticatedUser) {
    await this.usersService.changeOwnPassword(currentUser.id, dto.currentPassword, dto.newPassword);
  }

  @Post('avatar')
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('avatar', {
      storage: diskStorage({
        destination: AVATAR_UPLOAD_DIR,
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
    }),
  )
  async uploadAvatar(@UploadedFile() file: Express.Multer.File, @CurrentUser() currentUser: AuthenticatedUser) {
    if (!file) {
      throw new BadRequestException('Rasm fayli talab qilinadi');
    }
    const { user, previousFilename } = await this.usersService.setAvatar(currentUser.id, file.filename);
    if (previousFilename) {
      await fs.unlink(path.join(AVATAR_UPLOAD_DIR, previousFilename)).catch(() => undefined);
    }
    return this.usersService.toDto(user);
  }
}
