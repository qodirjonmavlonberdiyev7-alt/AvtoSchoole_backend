import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString } from 'class-validator';

export class CreateReportDto {
  @ApiProperty({ example: '2026-07-14' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ example: 'Iyul oyi uchun davomat va to\'lovlar hisoboti' })
  @IsOptional()
  @IsString()
  note?: string;
}
