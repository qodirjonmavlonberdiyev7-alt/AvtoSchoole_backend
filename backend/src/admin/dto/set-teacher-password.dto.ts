import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SetTeacherPasswordDto {
  @ApiProperty({ description: "Superadmin tanlagan yangi parol" })
  @IsString()
  @MinLength(4)
  newPassword: string;
}
