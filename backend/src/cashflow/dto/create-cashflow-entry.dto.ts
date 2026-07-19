import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CashflowType } from '@avtoschoole/shared';
import { IsDateString, IsEnum, IsNumber, IsOptional, IsPositive, IsString } from 'class-validator';

export class CreateCashflowEntryDto {
  @ApiProperty({ enum: CashflowType })
  @IsEnum(CashflowType)
  type: CashflowType;

  @ApiProperty({ example: 150000 })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({ example: '2026-07-14' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional({ example: "Avtomobil uchun benzin" })
  @IsOptional()
  @IsString()
  note?: string;
}
