import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { I18nService } from 'nestjs-i18n';
import { AuthTokensDto, LoginResponseDto, Role } from '@avtoschoole/shared';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';

interface AccessTokenPayload {
  sub: string;
  phone: string;
  role: Role;
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(RefreshToken) private readonly refreshTokenRepo: Repository<RefreshToken>,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly i18n: I18nService,
  ) {}

  async login(phone: string, password: string): Promise<LoginResponseDto> {
    const user = await this.usersService.findByPhoneWithPassword(phone);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException(this.i18n.t('messages.invalid_credentials'));
    }
    if (!user.isActive) {
      throw new UnauthorizedException(this.i18n.t('messages.user_inactive'));
    }

    const tokens = await this.issueTokens({
      id: user.id,
      phone: user.phone,
      role: user.role,
    });
    return { ...tokens, user: this.usersService.toDto(user) };
  }

  async refresh(refreshToken: string): Promise<AuthTokensDto> {
    let payload: { sub: string; jti: string };
    try {
      payload = this.jwtService.verify(refreshToken, { secret: this.config.get<string>('jwt.refreshSecret') });
    } catch {
      throw new UnauthorizedException(this.i18n.t('messages.invalid_refresh_token'));
    }

    const stored = await this.refreshTokenRepo.findOne({ where: { id: payload.jti, userId: payload.sub } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedException(this.i18n.t('messages.invalid_refresh_token'));
    }
    stored.revoked = true;
    await this.refreshTokenRepo.save(stored);

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.isActive) {
      throw new UnauthorizedException(this.i18n.t('messages.invalid_refresh_token'));
    }

    return this.issueTokens({ id: user.id, phone: user.phone, role: user.role });
  }

  async logout(userId: string): Promise<void> {
    await this.refreshTokenRepo.update({ userId, revoked: false }, { revoked: true });
  }

  /**
   * Issues a brand-new, fully-functional token pair for the given teacher, used by AdminService
   * when a superadmin switches into a teacher's account to manage it on their behalf - from the
   * backend's perspective this session is indistinguishable from that teacher logging in directly.
   */
  async impersonate(teacher: User): Promise<LoginResponseDto> {
    const tokens = await this.issueTokens({ id: teacher.id, phone: teacher.phone, role: teacher.role });
    return { ...tokens, user: this.usersService.toDto(teacher) };
  }

  private async issueTokens(user: { id: string; phone: string; role: Role }): Promise<AuthTokensDto> {
    const accessPayload: AccessTokenPayload = {
      sub: user.id,
      phone: user.phone,
      role: user.role,
    };
    const accessToken = this.jwtService.sign(accessPayload, {
      secret: this.config.get<string>('jwt.accessSecret'),
      expiresIn: this.config.get<string>('jwt.accessExpiresIn'),
    });

    const jti = randomUUID();
    const refreshExpiresIn = this.config.get<string>('jwt.refreshExpiresIn') ?? '30d';
    const refreshToken = this.jwtService.sign(
      { sub: user.id, jti },
      { secret: this.config.get<string>('jwt.refreshSecret'), expiresIn: refreshExpiresIn },
    );

    const expiresAt = new Date();
    expiresAt.setSeconds(expiresAt.getSeconds() + this.parseExpiresInSeconds(refreshExpiresIn));

    const refreshEntity = this.refreshTokenRepo.create({ id: jti, userId: user.id, expiresAt });
    await this.refreshTokenRepo.save(refreshEntity);

    return { accessToken, refreshToken };
  }

  private parseExpiresInSeconds(value: string): number {
    const match = /^(\d+)([smhd])$/.exec(value);
    if (!match) {
      return 60 * 60 * 24 * 30;
    }
    const amount = parseInt(match[1], 10);
    const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
    return amount * multipliers[match[2]];
  }
}
