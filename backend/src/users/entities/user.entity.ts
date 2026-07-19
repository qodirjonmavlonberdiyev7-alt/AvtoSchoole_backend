import { Language, Role } from '@avtoschoole/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  fullName: string;

  @Index({ unique: true })
  @Column()
  phone: string;

  @Column({ select: false })
  passwordHash: string;

  /**
   * Plaintext copy of a student's password, kept only so the teacher can look it up later
   * (the driving-school equivalent of a paper roster) - never set for the teacher's own account,
   * and never selected by default; `passwordHash` remains the one used for actual login checks.
   */
  @Column({ type: 'text', nullable: true, select: false })
  plainPassword: string | null;

  @Column({ type: 'enum', enum: Role })
  role: Role;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'enum', enum: Language, default: Language.UZ })
  language: Language;

  @Column({ type: 'uuid', nullable: true })
  createdById: string | null;

  /** Filename of the uploaded profile photo (see ProfileController) - null until the user sets one. */
  @Column({ type: 'varchar', nullable: true })
  avatarFilename: string | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
