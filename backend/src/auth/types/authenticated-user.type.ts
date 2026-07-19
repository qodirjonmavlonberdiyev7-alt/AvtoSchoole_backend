import { Role } from '@avtoschoole/shared';

export interface AuthenticatedUser {
  id: string;
  phone: string;
  role: Role;
}
