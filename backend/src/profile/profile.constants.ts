import * as fs from 'fs';
import * as path from 'path';

export const AVATAR_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'avatars');

fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
