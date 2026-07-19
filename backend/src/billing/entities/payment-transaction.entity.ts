import { PaymentMethod } from '@avtoschoole/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { GroupStudent } from '../../groups/entities/group-student.entity';
import { User } from '../../users/entities/user.entity';

/** A single payment made against a student's group enrollment (partial payments allowed). */
@Entity('payment_transactions')
export class PaymentTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  groupStudentId: string;

  @ManyToOne(() => GroupStudent, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupStudentId' })
  groupStudent: GroupStudent;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount: number;

  @Column({ type: 'enum', enum: PaymentMethod })
  method: PaymentMethod;

  @Column({ type: 'uuid' })
  recordedById: string;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'recordedById' })
  recordedBy: User;

  @Column({ type: 'varchar', nullable: true })
  note: string | null;

  @CreateDateColumn()
  paidAt: Date;
}
