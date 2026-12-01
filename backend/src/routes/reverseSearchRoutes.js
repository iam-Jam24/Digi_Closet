const express = require('express');
const multer = require('multer');
const authenticate = require('../middleware/authMiddleware');
const { aiRateLimiter } = require('../middleware/rateLimitMiddleware');
const { MAX_IMAGE_BYTES, ALLOWED_MIME_TYPES } = require('../services/reverseSearch/imageImport');
const {
  importImage, analyzeImage, searchProducts, storeLink,
} = require('../controllers/reverseSearchController');

const router = express.Router();

// Reverse Fashion Search takes images up to 10MB (the shared upload
// middleware stops at 5MB), so it has its own multer instance and messages.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) return cb(null, true);
    return cb(Object.assign(new Error('Only JPG, PNG and WEBP images are supported.'), { statusCode: 415 }));
  },
});

const singleImage = (req, res, next) => upload.single('image')(req, res, (err) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ success: false, message: 'Image is too large. The maximum size is 10MB.' });
  if (err?.name === 'MulterError') return res.status(400).json({ success: false, message: err.message });
  return next(err);
});

router.use(authenticate);
router.post('/import', aiRateLimiter, importImage);
router.post('/analyze', aiRateLimiter, singleImage, analyzeImage);
router.post('/products', aiRateLimiter, searchProducts);
router.post('/store-link', aiRateLimiter, storeLink);

module.exports = router;
