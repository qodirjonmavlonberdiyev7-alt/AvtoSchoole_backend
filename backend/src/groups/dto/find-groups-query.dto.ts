import { ApiPropertyOptional } from '@nestjs/swagger';
import { GroupStatus } from '@avtoschoole/shared';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export class FindGroupsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: GroupStatus })
  @IsOptional()
  @IsEnum(GroupStatus)
  status?: GroupStatus;
}
