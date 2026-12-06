const path = require('path');
const multer = require('multer');

const MAX_CSV_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB limit
const ALLOWED_CSV_MIME_TYPES = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
  'application/octet-stream',
]);

/**
 * Multer middleware for CSV uploads.
 * - Uses memoryStorage so the file stays in req.file.buffer (no temp files on disk)
 * - Rejects files without a .csv extension or exceeding 2 MB
 */
const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_CSV_SIZE_BYTES },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isCsvExt = ext === '.csv';
    const isAllowedMime = ALLOWED_CSV_MIME_TYPES.has(file.mimetype);

    if (!isCsvExt || !isAllowedMime) {
      const err = new Error('Only .csv files are allowed');
      err.statusCode = 400;
      return cb(err);
    }

    cb(null, true);
  },
});

module.exports = uploadCsv;
