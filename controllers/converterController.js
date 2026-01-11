import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
import PDFDocument from 'pdfkit';
import Papa from 'papaparse';
import showdown from 'showdown';
import TurndownService from 'turndown';

const converter = new showdown.Converter();
const turndownService = new TurndownService();

const deleteFile = (filePath) => {
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
};

const createPdfFromText = (text, outputPath) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(outputPath);
    doc.pipe(stream);
    doc.fontSize(12).text(text, 100, 100);
    doc.end();
    stream.on('finish', resolve);
    stream.on('error', reject);
  });
};

const createDocxFromText = async (text, outputPath) => {
  const doc = new Document({
    sections: [{
      properties: {},
      children: text.split('\n').map(line => 
        new Paragraph({ children: [new TextRun(line)] })
      ),
    }],
  });
  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(outputPath, buffer);
};

export const convertFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const { targetFormat } = req.body;
    const inputPath = req.file.path;
    const originalName = req.file.originalname;
    const ext = path.extname(originalName).toLowerCase().replace('.', '');
    
    const outputFileName = `converted-${Date.now()}.${targetFormat}`;
    const outputPath = path.join('uploads', outputFileName);

    if (ext === 'pdf' && targetFormat === 'txt') {
      const dataBuffer = fs.readFileSync(inputPath);
      const data = await pdfParse(dataBuffer);
      fs.writeFileSync(outputPath, data.text);
    }
    else if (ext === 'pdf' && targetFormat === 'docx') {
      const dataBuffer = fs.readFileSync(inputPath);
      const data = await pdfParse(dataBuffer);
      await createDocxFromText(data.text, outputPath);
    }
    else if (ext === 'docx' && targetFormat === 'txt') {
      const result = await mammoth.extractRawText({ path: inputPath });
      fs.writeFileSync(outputPath, result.value);
    }
    else if (ext === 'docx' && targetFormat === 'pdf') {
      const result = await mammoth.extractRawText({ path: inputPath });
      await createPdfFromText(result.value, outputPath);
    }
    else if (ext === 'docx' && targetFormat === 'html') {
      const result = await mammoth.convertToHtml({ path: inputPath });
      fs.writeFileSync(outputPath, result.value);
    }
    else if (ext === 'txt' && targetFormat === 'pdf') {
      const text = fs.readFileSync(inputPath, 'utf8');
      await createPdfFromText(text, outputPath);
    }
    else if (ext === 'txt' && targetFormat === 'docx') {
      const text = fs.readFileSync(inputPath, 'utf8');
      await createDocxFromText(text, outputPath);
    }
    else if (ext === 'md' && targetFormat === 'html') {
      const text = fs.readFileSync(inputPath, 'utf8');
      const html = converter.makeHtml(text);
      fs.writeFileSync(outputPath, html);
    }
    else if (ext === 'html' && targetFormat === 'md') {
      const html = fs.readFileSync(inputPath, 'utf8');
      const md = turndownService.turndown(html);
      fs.writeFileSync(outputPath, md);
    }
    else if (ext === 'csv' && targetFormat === 'json') {
      const csvData = fs.readFileSync(inputPath, 'utf8');
      const json = Papa.parse(csvData, { header: true }).data;
      fs.writeFileSync(outputPath, JSON.stringify(json, null, 2));
    }
    else if (ext === 'json' && targetFormat === 'csv') {
      const jsonData = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
      const csv = Papa.unparse(jsonData);
      fs.writeFileSync(outputPath, csv);
    }
    else {
      deleteFile(inputPath);
      return res.status(400).json({ error: `Conversion from .${ext} to .${targetFormat} not supported` });
    }

    res.download(outputPath, `converted-${originalName.split('.')[0]}.${targetFormat}`, (err) => {
      if (err) console.error(err);
      deleteFile(inputPath);
      deleteFile(outputPath);
    });

  } catch (error) {
    console.error(error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({ error: 'Conversion failed', details: error.message });
  }
};
