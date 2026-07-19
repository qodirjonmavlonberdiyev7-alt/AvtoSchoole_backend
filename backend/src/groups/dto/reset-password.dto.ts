import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({ description: "O'qituvchi tanlagan yangi parol" })
  @IsString()
  @MinLength(4)
  newPassword: string;
}
