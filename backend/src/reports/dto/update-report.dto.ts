import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { CreateReportDto } from './create-report.dto';

export class UpdateReportDto extends PartialType(CreateReportDto) {
  /** JSON-encoded array of existing image filenames to drop - multipart forms carry everything as strings. */
  @ApiPropertyOptional({ example: '["a1b2c3.jpg"]' })
  @IsOptional()
  @IsString()
  removeImages?: string;
}
