import { PartialType, PickType } from '@nestjs/swagger';
import { CreateGroupDto } from './create-group.dto';

export class UpdateGroupDto extends PartialType(
  PickType(CreateGroupDto, [
    'name',
    'category',
    'totalAmount',
    'startDate',
    'endDate',
    'telegramLink',
    'instagramLink',
  ] as const),
) {}
