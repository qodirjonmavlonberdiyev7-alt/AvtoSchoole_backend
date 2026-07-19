import * as fs from 'fs';
import * as path from 'path';

export const REPORTS_UPLOAD_DIR = path.join(process.cwd(), 'uploads', 'reports');

fs.mkdirSync(REPORTS_UPLOAD_DIR, { recursive: true });
