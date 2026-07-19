import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetTeacherActiveDto {
  @ApiProperty()
  @IsBoolean()
  isActive: boolean;
}
