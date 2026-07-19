import { ApiPropertyOptional, ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateNoteDto {
  @ApiPropertyOptional({ example: "Sug'urta agentiga qo'ng'iroq qilish" })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ example: "Ertaga ertalab yangi o'quvchilar bilan bog'lanish kerak" })
  @IsString()
  @MinLength(1)
  content: string;
}
