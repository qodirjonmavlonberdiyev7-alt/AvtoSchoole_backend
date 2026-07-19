import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsString, MinLength } from 'class-validator';

export class CreateInsuranceDto {
  @ApiProperty({ example: '2026-07-08' })
  @IsDateString()
  insuredAt: string;

  @ApiProperty({ example: '2027-07-08' })
  @IsDateString()
  expiresAt: string;

  @ApiProperty({ example: '+998901234567' })
  @IsString()
  phone: string;

  @ApiProperty({ example: 'Aliyev Ali Aliyevich' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: 'Chevrolet Cobalt' })
  @IsString()
  carBrand: string;

  @ApiProperty({ example: '01A123BC' })
  @IsString()
  plateNumber: string;
}
