import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { CreateNoteDto } from './create-note.dto';

export class UpdateNoteDto extends PartialType(CreateNoteDto) {
  /** JSON-encoded array of existing image filenames to drop - multipart forms carry everything as strings. */
  @ApiPropertyOptional({ example: '["a1b2c3.jpg"]' })
  @IsOptional()
  @IsString()
  removeImages?: string;
}
