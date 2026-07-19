import * as fs from 'fs';
import * as path from 'path';

export const NOTES_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'notes');

fs.mkdirSync(NOTES_UPLOAD_DIR, { recursive: true });
