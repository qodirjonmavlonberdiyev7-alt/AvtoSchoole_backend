import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class CreateTeacherDto {
  @ApiProperty({ example: 'Aliyev Vali Aliyevich' })
  @IsString()
  @MinLength(2)
  fullName: string;

  @ApiProperty({ example: '+998901234567' })
  @IsString()
  phone: string;

  @ApiProperty({ description: "O'qituvchi uchun login paroli" })
  @IsString()
  @MinLength(4)
  password: string;
}
