import { CashflowType } from '@avtoschoole/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

/** The teacher's own business cash flow (income/expense) - separate from student billing, which is tracked per-group in PaymentTransaction. */
@Entity('cashflow_entries')
export class CashflowEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  teacherId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column({ type: 'enum', enum: CashflowType })
  type: CashflowType;

  @Column({ type: 'numeric', precision: 12, scale: 2 })
  amount: number;

  @Index()
  @Column({ type: 'date' })
  date: string;

  @Column({ type: 'varchar', nullable: true })
  note: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
