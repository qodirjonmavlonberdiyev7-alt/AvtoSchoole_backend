import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindNotificationsQueryDto extends PaginationQueryDto {
  /**
   * Kept as a raw 'true'/'false' string rather than a `boolean` field: with the global
   * ValidationPipe's `enableImplicitConversion`, class-transformer's automatic boolean coercion
   * runs `Boolean(value)` on the incoming query string BEFORE any custom @Transform gets a
   * chance to fix it - so `?unreadOnly=false` was silently becoming `true` (any non-empty string
   * is truthy). Comparing the raw string in the service sidesteps that entirely.
   */
  @ApiPropertyOptional({ description: 'Only return notifications that have not been read yet ("true"/"false")' })
  @IsOptional()
  @IsIn(['true', 'false'])
  unreadOnly?: string;
}
