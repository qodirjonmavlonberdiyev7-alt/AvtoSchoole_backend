import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

/**
 * A single dated lesson slot on a teacher's one shared schedule (e.g. 2026-07-15 18:00-20:00),
 * shown identically across all of that teacher's groups - one calendar, not a separate one per
 * group. Entries are tied to one specific calendar date rather than a recurring weekday, since
 * the actual weekly plan shifts from week to week - the teacher fills it in fresh each week.
 */
@Entity('schedule_entries')
export class ScheduleEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  teacherId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'teacherId' })
  teacher: User;

  @Index()
  @Column({ type: 'date' })
  date: string;

  /** "HH:mm" 24-hour format. */
  @Column({ type: 'varchar', length: 5 })
  startTime: string;

  @Column({ type: 'varchar', length: 5 })
  endTime: string;

  /** Free-text description of what happens in this slot, e.g. "Nazariy dars" or "Test topshirish". */
  @Column({ type: 'varchar', nullable: true })
  topic: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
