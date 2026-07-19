import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransferDirection } from '@avtoschoole/shared';
import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateTransferDto {
  @ApiPropertyOptional({ enum: TransferDirection })
  @IsEnum(TransferDirection)
  direction: TransferDirection;

  @ApiPropertyOptional({ example: 'Najot Ta\'lim - Chilonzor filiali' })
  @IsString()
  @MinLength(2)
  branchName: string;

  @ApiPropertyOptional({ example: '2026-07-10' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;

  @ApiPropertyOptional({
    description:
      "Mavjud guruh-a'zolik yozuvi (GroupStudent) id'si - odatda \"berildi\" yo'nalishi uchun, o'zining allaqachon guruhga qo'shilgan o'quvchisi tanlanganda",
  })
  @IsOptional()
  @IsUUID()
  groupStudentId?: string;

  @ApiPropertyOptional({
    description:
      "\"olindi\" yo'nalishi uchun - o'quvchi hali tizimda yo'q, shu guruhga endi qo'shilyapti (groupStudentId o'rniga)",
  })
  @IsOptional()
  @IsUUID()
  groupId?: string;

  @ApiPropertyOptional({ description: "Guruhga qo'shilayotgan mavjud o'quvchi (groupId bilan birga)" })
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @ApiPropertyOptional({ description: "Guruhga qo'shilayotgan yangi o'quvchi F.I.Sh. (studentId berilmasa)" })
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @ApiPropertyOptional({ example: '+998901234567', description: "Yangi o'quvchi telefon raqami (studentId berilmasa)" })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ description: "O'qituvchi tanlagan parol - yangi o'quvchi uchun (studentId berilmasa)" })
  @IsOptional()
  @IsString()
  @MinLength(4)
  password?: string;
}
