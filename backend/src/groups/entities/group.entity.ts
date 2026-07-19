import { GroupStatus } from '@avtoschoole/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { GroupStudent } from './group-student.entity';

@Entity('groups')
export class Group {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  /** Driving license category this group is training for, e.g. "B", "C", "BC". */
  @Column({ default: 'B' })
  category: string;

  /** Agreed price for the group; new students inherit this as their ledger totalAmount. */
  @Column({ type: 'numeric', precision: 12, scale: 2 })
  totalAmount: number;

  @Index()
  @Column({ type: 'uuid' })
  teacherId: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column({ type: 'enum', enum: GroupStatus, default: GroupStatus.ACTIVE })
  status: GroupStatus;

  @Column({ type: 'date' })
  startDate: string;

  @Column({ type: 'date', nullable: true })
  endDate: string | null;

  @Column({ type: 'varchar', nullable: true })
  telegramLink: string | null;

  @Column({ type: 'varchar', nullable: true })
  instagramLink: string | null;

  @OneToMany(() => GroupStudent, (member) => member.group)
  members: GroupStudent[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
