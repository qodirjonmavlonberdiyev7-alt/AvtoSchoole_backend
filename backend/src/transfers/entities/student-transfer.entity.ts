import { TransferDirection } from '@avtoschoole/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { GroupStudent } from '../../groups/entities/group-student.entity';

/** A log entry for a single student exchanged with another (externally-run) driving-school branch. */
@Entity('student_transfers')
export class StudentTransfer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  teacherId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column({ type: 'enum', enum: TransferDirection })
  direction: TransferDirection;

  @Column()
  branchName: string;

  /** The teacher's own group-enrollment record this transfer refers to - gives us the student and the group (with its dates/price) without duplicating that data here. */
  @Index()
  @Column({ type: 'uuid' })
  groupStudentId: string;

  @ManyToOne(() => GroupStudent, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupStudentId' })
  groupStudent: GroupStudent;

  @Index()
  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
