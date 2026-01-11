import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import PDFDocument from 'pdfkit';
import { verifyCredits } from '../middleware/verifyCredits.js';

// Helper to delete file after processing
const deleteFile = (path) => {
  if (fs.existsSync(path)) {
    fs.unlinkSync(path);
  }
};

/**
 * Convert PDF to Text
 * POST /api/pdf/to-text
 * Consumes 1 Credit (handled in performAction wrapper ideally, or manually here)
 */
export const convertPdfToText = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded' });
    }

    const dataBuffer = fs.readFileSync(req.file.path);
    
    try {
      const data = await pdfParse(dataBuffer);
      
      // Clean up uploaded file
      deleteFile(req.file.path);

      res.status(200).json({
        success: true,
        text: data.text,
        info: {
          pages: data.numpages,
          version: data.version
        }
      });
    } catch (parseError) {
      deleteFile(req.file.path);
      throw new Error('Failed to parse PDF');
    }
  } catch (error) {
    console.error('PDF to Text Error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({ error: 'Failed to convert PDF' });
  }
};

/**
 * Convert Text to PDF
 * POST /api/pdf/from-text
 */
export const convertTextToPdf = async (req, res) => {
  try {
    const { text, title } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text content is required' });
    }

    const doc = new PDFDocument();
    
    // Set headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${title || 'document'}.pdf"`);

    // Pipe PDF to response
    doc.pipe(res);

    // Add content
    if (title) {
      doc.fontSize(20).text(title, { align: 'center' }).moveDown();
    }
    
    doc.fontSize(12).text(text, {
      align: 'justify',
      columns: 1
    });

    doc.end();

  } catch (error) {
    console.error('Text to PDF Error:', error);
    res.status(500).json({ error: 'Failed to generate PDF' });
  }
};
