import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsString, Matches, MinLength } from 'class-validator';

export class CreateScheduleEntryDto {
  @ApiProperty({ example: '2026-07-15' })
  @IsDateString()
  date: string;

  @ApiProperty({ example: '18:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  startTime: string;

  @ApiProperty({ example: '20:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  endTime: string;

  @ApiProperty({ example: 'Nazariy dars', description: 'Bu darsda nima o\'tilishi (mavzu)' })
  @IsString()
  @MinLength(2)
  topic: string;
}
