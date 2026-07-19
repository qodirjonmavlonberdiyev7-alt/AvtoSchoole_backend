import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class AddStudentDto {
  @ApiPropertyOptional({ description: 'Mavjud o\'quvchi tanlanganda' })
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @ApiPropertyOptional({ description: "Yangi o'quvchi yaratilganda (studentId berilmasa majburiy)" })
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @ApiPropertyOptional({ example: '+998901234567', description: "Yangi o'quvchi yaratilganda (studentId berilmasa majburiy)" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: "O'qituvchi tanlagan parol - yangi o'quvchi yaratilganda (studentId berilmasa majburiy)" })
  @IsOptional()
  @IsString()
  @MinLength(4)
  password?: string;
}
