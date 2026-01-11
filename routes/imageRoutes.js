import express from 'express';
import multer from 'multer';
import { convertImage, generateCaption, generateImage, removeBg } from '../controllers/imageController.js';
import { verifyCredits } from '../middleware/verifyCredits.js';

const router = express.Router();

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

router.post('/convert', verifyCredits, upload.single('image'), convertImage);
router.post('/caption', verifyCredits, upload.single('image'), generateCaption);
router.post('/generate', verifyCredits, generateImage);
router.post('/remove-bg', verifyCredits, upload.single('image'), removeBg);

export default router;
