import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

/** A car-insurance policy an instructor (teacher) has arranged for a client - separate from the driving course itself. */
@Entity('insurance_records')
export class Insurance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  teacherId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Column({ type: 'date' })
  insuredAt: string;

  @Index()
  @Column({ type: 'date' })
  expiresAt: string;

  @Column()
  phone: string;

  @Column()
  fullName: string;

  @Column()
  carBrand: string;

  @Column()
  plateNumber: string;

  @CreateDateColumn()
  createdAt: Date;
}
