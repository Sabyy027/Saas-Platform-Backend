/**
 * Example AI Routes with Credit Verification
 * Demonstrates how to use verifyCredits middleware
 */

import express from 'express';
import { verifyCredits, verifyMinimumCredits } from '../middleware/verifyCredits.js';
import { deductCredits } from '../models/userModel.js';

const router = express.Router();

/**
 * Example: Text Generation Endpoint
 * Cost: 1 credit
 * Uses basic verifyCredits middleware
 */
router.post('/text-generation', verifyCredits, async (req, res) => {
  try {
    const { clerkId, prompt } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_TEXT_GENERATION) || 1;

    // Validate prompt
    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required',
      });
    }

    // Credits already verified by middleware
    console.log(`User ${clerkId} has ${req.userCredits} credits`);

    // Deduct credits BEFORE calling AI service
    const updatedUser = await deductCredits(clerkId, creditCost);

    // TODO: Call Gemini API here
    // const result = await callGeminiAPI(prompt);
    
    // Placeholder response
    const result = {
      text: `AI Response to: "${prompt}"`,
      model: 'gemini-pro',
      timestamp: new Date().toISOString(),
    };

    res.status(200).json({
      success: true,
      data: result,
      creditsUsed: creditCost,
      remainingCredits: updatedUser.credit_balance,
    });
  } catch (error) {
    console.error('❌ Error in text generation:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to generate text',
    });
  }
});

/**
 * Example: Image Generation Endpoint
 * Cost: 3 credits
 * Uses verifyMinimumCredits(3) middleware
 */
router.post('/image-generation', verifyMinimumCredits(3), async (req, res) => {
  try {
    const { clerkId, prompt } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_IMAGE_GENERATION) || 3;

    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required',
      });
    }

    // User has at least 3 credits (verified by middleware)
    console.log(`User ${clerkId} has ${req.userCredits} credits`);

    // Deduct credits
    const updatedUser = await deductCredits(clerkId, creditCost);

    // TODO: Call ClipDrop API here
    // const imageUrl = await callClipDropAPI(prompt);

    // Placeholder response
    const result = {
      imageUrl: 'https://example.com/generated-image.png',
      prompt: prompt,
      timestamp: new Date().toISOString(),
    };

    res.status(200).json({
      success: true,
      data: result,
      creditsUsed: creditCost,
      remainingCredits: updatedUser.credit_balance,
    });
  } catch (error) {
    console.error('❌ Error in image generation:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to generate image',
    });
  }
});

/**
 * Example: Image Edit Endpoint
 * Cost: 2 credits
 * Uses verifyMinimumCredits(2) middleware
 */
router.post('/image-edit', verifyMinimumCredits(2), async (req, res) => {
  try {
    const { clerkId, imageUrl, instructions } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_IMAGE_EDIT) || 2;

    if (!imageUrl || !instructions) {
      return res.status(400).json({
        success: false,
        error: 'Image URL and instructions are required',
      });
    }

    // User has at least 2 credits (verified by middleware)
    console.log(`User ${clerkId} has ${req.userCredits} credits`);

    // Deduct credits
    const updatedUser = await deductCredits(clerkId, creditCost);

    // TODO: Call Cloudinary API here
    // const editedImageUrl = await callCloudinaryAPI(imageUrl, instructions);

    // Placeholder response
    const result = {
      originalUrl: imageUrl,
      editedUrl: 'https://example.com/edited-image.png',
      instructions: instructions,
      timestamp: new Date().toISOString(),
    };

    res.status(200).json({
      success: true,
      data: result,
      creditsUsed: creditCost,
      remainingCredits: updatedUser.credit_balance,
    });
  } catch (error) {
    console.error('❌ Error in image editing:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to edit image',
    });
  }
});

export default router;
