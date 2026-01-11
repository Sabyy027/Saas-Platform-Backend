import express from 'express';
import multer from 'multer';
import { convertFile } from '../controllers/converterController.js';
import { verifyCredits } from '../middleware/verifyCredits.js';

const router = express.Router();

const upload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// POST /api/convert
router.post('/', verifyCredits, upload.single('file'), convertFile);

export default router;
