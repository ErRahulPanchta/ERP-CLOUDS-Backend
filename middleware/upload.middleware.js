import multer from 'multer';
import fs from 'fs';

const uploadDir = 'tmp_uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

export const upload = multer({ storage, limits: { fileSize: 100 * 1024 * 1024 } }); // 100MB
