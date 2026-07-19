import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class RemoveStudentDto {
  @ApiPropertyOptional({ example: "To'lovni to'xtatgani sababli chetlatildi" })
  @IsOptional()
  @IsString()
  reason?: string;
}
