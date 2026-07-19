import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { I18nService } from 'nestjs-i18n';
import { Language, Role, UserDto } from '@avtoschoole/shared';
import { User } from './entities/user.entity';

const PASSWORD_SALT_ROUNDS = 10;

/**
 * No standalone HTTP surface of its own - consumed by `GroupsService` (teacher enrolling
 * students) and `AdminService` (superadmin managing teacher accounts).
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly i18n: I18nService,
  ) {}

  /** Used by GroupsService when the teacher enrolls a brand-new student while adding them to a group. */
  async createStudentDirect(fullName: string, phone: string, password: string, createdById: string): Promise<User> {
    return this.createUser(fullName, phone, password, Role.STUDENT, createdById);
  }

  /** Used by AdminService when the superadmin creates a new teacher account. */
  async createTeacher(fullName: string, phone: string, password: string, createdById: string): Promise<User> {
    return this.createUser(fullName, phone, password, Role.TEACHER, createdById);
  }

  private async createUser(
    fullName: string,
    phone: string,
    password: string,
    role: Role,
    createdById: string,
  ): Promise<User> {
    const existing = await this.userRepo.findOne({ where: { phone } });
    if (existing) {
      throw new ConflictException(this.i18n.t('messages.phone_taken'));
    }

    const passwordHash = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS);
    const user = this.userRepo.create({
      fullName,
      phone,
      passwordHash,
      plainPassword: password,
      role,
      language: Language.UZ,
      createdById,
    });
    return this.userRepo.save(user);
  }

  /** Used by AdminService to list all teacher accounts. */
  async listByRole(role: Role): Promise<User[]> {
    return this.userRepo.find({ where: { role }, order: { createdAt: 'DESC' } });
  }

  /** Used by AdminService for the registration-stats overview. */
  async countByRole(role: Role): Promise<number> {
    return this.userRepo.count({ where: { role } });
  }

  async countByRoleSince(role: Role, since: Date): Promise<number> {
    return this.userRepo
      .createQueryBuilder('user')
      .where('user.role = :role', { role })
      .andWhere('user.createdAt >= :since', { since })
      .getCount();
  }

  /** Used by AdminService when the superadmin activates/deactivates a teacher account. */
  async setActive(userId: string, isActive: boolean): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    user.isActive = isActive;
    return this.userRepo.save(user);
  }

  /** Sets a teacher-chosen new password for a student who lost/forgot theirs. */
  async resetPassword(userId: string, newPassword: string): Promise<void> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    user.passwordHash = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS);
    user.plainPassword = newPassword;
    await this.userRepo.save(user);
  }

  /** Lets the teacher look up a student's current password, e.g. to remind them or hand it out again. */
  async getPlainPassword(userId: string): Promise<string | null> {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.plainPassword')
      .where('user.id = :userId', { userId })
      .getOne();
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    return user.plainPassword;
  }

  /** Self-service: the user edits their own name/phone from the Profile page. */
  async updateProfile(userId: string, fullName?: string, phone?: string): Promise<User> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    if (phone && phone !== user.phone) {
      const existing = await this.userRepo.findOne({ where: { phone } });
      if (existing) {
        throw new ConflictException(this.i18n.t('messages.phone_taken'));
      }
      user.phone = phone;
    }
    if (fullName) {
      user.fullName = fullName;
    }
    return this.userRepo.save(user);
  }

  /** Self-service: the user changes their own password, proving they know the current one first. */
  async changeOwnPassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.id = :userId', { userId })
      .getOne();
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new UnauthorizedException(this.i18n.t('messages.current_password_invalid'));
    }
    await this.resetPassword(userId, newPassword);
  }

  /** Self-service: the user uploads/replaces their own profile photo. Returns the previous filename, if any, for cleanup. */
  async setAvatar(userId: string, filename: string): Promise<{ user: User; previousFilename: string | null }> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(this.i18n.t('messages.user_not_found'));
    }
    const previousFilename = user.avatarFilename;
    user.avatarFilename = filename;
    const saved = await this.userRepo.save(user);
    return { user: saved, previousFilename };
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepo.findOne({ where: { id } });
  }

  async findByPhoneWithPassword(phone: string): Promise<User | null> {
    return this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.phone = :phone', { phone })
      .getOne();
  }

  toDto(user: User): UserDto {
    return {
      id: user.id,
      fullName: user.fullName,
      phone: user.phone,
      role: user.role,
      isActive: user.isActive,
      language: user.language,
      avatarFilename: user.avatarFilename,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
