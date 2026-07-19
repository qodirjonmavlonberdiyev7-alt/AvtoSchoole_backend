import 'reflect-metadata';
import { config } from 'dotenv';
import * as bcrypt from 'bcrypt';
import type { Repository } from 'typeorm';
import { Language, Role } from '@avtoschoole/shared';
import { AppDataSource } from '../data-source';
import { User } from '../../users/entities/user.entity';

config();

async function seedUser(
  userRepo: Repository<User>,
  role: Role,
  phone: string,
  password: string,
  fullName: string,
  label: string,
): Promise<void> {
  const existing = await userRepo.findOne({ where: { phone } });
  if (existing) {
    // eslint-disable-next-line no-console
    console.log(`${label} (${phone}) allaqachon mavjud, seed o'tkazib yuborildi.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = userRepo.create({
    fullName,
    phone,
    passwordHash,
    plainPassword: password,
    role,
    language: Language.UZ,
    isActive: true,
    createdById: null,
  });
  await userRepo.save(user);

  // eslint-disable-next-line no-console
  console.log(`${label} yaratildi: ${phone} / ${password}`);
}

async function run() {
  await AppDataSource.initialize();
  const userRepo = AppDataSource.getRepository(User);

  await seedUser(
    userRepo,
    Role.SUPERADMIN,
    process.env.SEED_SUPERADMIN_PHONE ?? '+998901112233',
    process.env.SEED_SUPERADMIN_PASSWORD ?? 'Superadmin123!',
    process.env.SEED_SUPERADMIN_NAME ?? 'Superadmin',
    'Superadmin',
  );

  await seedUser(
    userRepo,
    Role.TEACHER,
    process.env.SEED_TEACHER_PHONE ?? '+998900000000',
    process.env.SEED_TEACHER_PASSWORD ?? 'Teacher123!',
    process.env.SEED_TEACHER_NAME ?? "O'qituvchi",
    "O'qituvchi",
  );

  await AppDataSource.destroy();
}

run().catch((error) => {
  // eslint-disable-next-line no-console
  console.error('Seed xatolik bilan tugadi:', error);
  process.exit(1);
});
