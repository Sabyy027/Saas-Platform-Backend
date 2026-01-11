import express from 'express';
import multer from 'multer';
import { convertPdfToText, convertTextToPdf } from '../controllers/pdfController.js';
import { verifyCredits } from '../middleware/verifyCredits.js';

const router = express.Router();

// Configure Multer for file uploads
const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are allowed'), false);
    }
  }
});

// Routes
// Note: We should ideally deduct credits for these tools too.
// For now, shielding them with verifyCredits to ensure user is logged in and has > 0 credits.

router.post('/to-text', verifyCredits, upload.single('pdf'), convertPdfToText);
router.post('/from-text', verifyCredits, convertTextToPdf);

export default router;
