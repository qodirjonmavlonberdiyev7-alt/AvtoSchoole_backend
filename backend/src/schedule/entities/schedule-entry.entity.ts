import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Group } from '../../groups/entities/group.entity';

/**
 * A single dated lesson slot for a group (e.g. 2026-07-15 18:00-20:00). Entries are tied to one
 * specific calendar date rather than a recurring weekday, since a group's actual weekly schedule
 * shifts from week to week - the teacher fills it in fresh each week.
 */
@Entity('schedule_entries')
export class ScheduleEntry {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  groupId: string;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'groupId' })
  group: Group;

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
