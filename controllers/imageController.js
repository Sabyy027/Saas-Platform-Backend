import fs from 'fs';
import sharp from 'sharp';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { deductCredits } from '../models/userModel.js';
import { removeBackground } from '@imgly/background-removal-node';

// Init Gemini (reusing logic or new instance)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const deleteFile = (path) => {
  if (fs.existsSync(path)) fs.unlinkSync(path);
};

/**
 * Convert Image Format
 * POST /api/image/convert
 */
export const convertImage = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    
    const { format } = req.body; // 'png', 'jpeg', 'webp', 'avif'
    const supportedFormats = ['png', 'jpeg', 'webp', 'avif'];

    if (!supportedFormats.includes(format)) {
      deleteFile(req.file.path);
      return res.status(400).json({ error: 'Unsupported format requested' });
    }

    const outputPath = `uploads/converted-${Date.now()}.${format}`;

    await sharp(req.file.path)
      .toFormat(format)
      .toFile(outputPath);

    // Clean input file
    deleteFile(req.file.path);

    res.download(outputPath, `converted-image.${format}`, (err) => {
      if (err) console.error('Download error:', err);
      deleteFile(outputPath); // Clean output after sent
    });

  } catch (error) {
    console.error('Image Conversion Error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({ error: 'Image conversion failed' });
  }
};

/**
 * Generate Image Caption (Gemini Vision)
 * POST /api/image/caption
 */
export const generateCaption = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    const { mood = 'creative' } = req.body;

    // Read file as base64
    const fileData = fs.readFileSync(req.file.path);
    const imagePart = {
      inlineData: {
        data: fileData.toString('base64'),
        mimeType: req.file.mimetype,
      },
    };

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" }); // Use 1.5 Flash for vision
    const prompt = `Write a catchy social media caption for this image. Mood: ${mood}. Include relevant hashtags. Return ONLY the caption text.`;

    const result = await model.generateContent([prompt, imagePart]);
    const response = await result.response;
    const caption = response.text();

    deleteFile(req.file.path);

    res.status(200).json({ success: true, caption });

  } catch (error) {
    console.error('Caption Generation Error:', error);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({ error: 'Caption generation failed' });
  }
};

/**
 * Generate Image (Imagen 3)
 * POST /api/image/generate
 */
export const generateImage = async (req, res) => {
  try {
    const { prompt, style, clerkId } = req.body;
    const CREDIT_COST = 5;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    console.log(`🎨 Generating image for ${clerkId}: "${prompt}"`);

    // Use Pollinations.ai (Reliable, no-key, high quality)
    // Enhance prompt with style
    const enhancedPrompt = style ? `${prompt}, ${style} style, high quality, 8k, detailed` : `${prompt}, high quality, 8k`;
    const encodedPrompt = encodeURIComponent(enhancedPrompt);
    const seed = Math.floor(Math.random() * 1000000);

    const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=1024&height=1024&seed=${seed}&nologo=true&model=flux`;

    console.log(`📤 Fetching from Pollinations: ${imageUrl}`);

    const response = await fetch(imageUrl);

    if (!response.ok) {
       throw new Error(`Generation failed: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Image = buffer.toString('base64');

    // Deduct credits
    await deductCredits(clerkId, CREDIT_COST);

    console.log('✅ Image generated successfully');

    res.status(200).json({
      success: true,
      image: `data:image/jpeg;base64,${base64Image}`,
      creditsUsed: CREDIT_COST
    });

  } catch (error) {
    console.error('Image Generation Error:', error.message);
    res.status(500).json({ 
      error: 'Image generation failed',
      details: error.message
    });
  }
};

/**
 * Remove Background
 * POST /api/image/remove-bg
 */
export const removeBg = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
    
    const { clerkId } = req.body;
    console.log(`🖼️ Removing background for ${req.file.originalname}`);
    const CREDIT_COST = 5;

    // Read file
    const blob = await removeBackground(req.file.path);
    const arrayBuffer = await blob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    
    deleteFile(req.file.path);

    const base64Image = buffer.toString('base64');
    
    if (clerkId) {
        await deductCredits(clerkId, CREDIT_COST);
    }

    res.status(200).json({
      success: true,
      image: `data:image/png;base64,${base64Image}`,
      creditsUsed: CREDIT_COST
    });

  } catch (error) {
    console.error('BG Removal Error:', error.message);
    if (req.file) deleteFile(req.file.path);
    res.status(500).json({ error: 'Background removal failed', details: error.message });
  }
};
