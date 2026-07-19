import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsNumber, IsOptional, IsPositive, IsString, MinLength } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'B-kategoriya, kechki guruh' })
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty({ example: 'B', description: 'Haydovchilik toifasi (B, C, D, BC va h.k.)' })
  @IsString()
  @MinLength(1)
  category: string;

  @ApiProperty({ example: 1500000, description: "Guruh uchun kelishilgan umumiy to'lov summasi" })
  @IsNumber()
  @IsPositive()
  totalAmount: number;

  @ApiProperty({ example: '2026-07-15' })
  @IsDateString()
  startDate: string;

  @ApiProperty({ example: '2026-10-15', description: 'Guruhning tugash sanasi (shakllantirishda kiritiladi)' })
  @IsDateString()
  endDate: string;

  @ApiPropertyOptional({ example: 'https://t.me/mygrouplink' })
  @IsOptional()
  @IsString()
  telegramLink?: string;

  @ApiPropertyOptional({ example: 'https://instagram.com/mygrouplink' })
  @IsOptional()
  @IsString()
  instagramLink?: string;
}
