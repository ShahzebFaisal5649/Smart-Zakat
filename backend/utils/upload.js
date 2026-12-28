const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const EXTENSIONS = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
  'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/ogg': '.ogv',
};

const uploadRoot = path.join(__dirname, '..', 'uploads');

// File names are random and the extension comes from the accepted MIME type,
// never from the client supplied name.
function createUpload({ folder, mimeTypes, maxMb }) {
  const dir = path.join(uploadRoot, folder);
  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir)),
      filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${EXTENSIONS[file.mimetype]}`),
    }),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      if (mimeTypes.includes(file.mimetype)) return cb(null, true);
      const err = new Error(`File type ${file.mimetype} is not allowed.`);
      err.status = 400;
      cb(err);
    },
  });
}

module.exports = { createUpload, uploadRoot };
