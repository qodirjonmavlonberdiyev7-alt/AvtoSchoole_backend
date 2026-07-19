import { GroupMembershipStatus } from '@avtoschoole/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Group } from './group.entity';

@Entity('group_students')
export class GroupStudent {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  groupId: string;

  @ManyToOne(() => Group, (group) => group.members, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Group;

  @Column({ type: 'uuid' })
  studentId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'studentId' })
  student: User;

  @Column({ type: 'enum', enum: GroupMembershipStatus, default: GroupMembershipStatus.ACTIVE })
  status: GroupMembershipStatus;

  /** Kelishilgan umumiy to'lov summasi (guruh narxi); qoldiq balans PaymentTransaction'lar yig'indisidan hisoblanadi. */
  @Column({ type: 'numeric', precision: 12, scale: 2 })
  totalAmount: number;

  @CreateDateColumn()
  joinedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  removedAt: Date | null;

  @Column({ type: 'varchar', nullable: true })
  removedReason: string | null;
}
