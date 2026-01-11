/**
 * Gemini AI Controller
 * Handles text generation using Google Gemini API
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { deductCredits } from '../models/userModel.js';

// Initialize Gemini AI
let genAI;
let model;

/**
 * Initialize Gemini AI client
 */
const initializeGemini = () => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      console.warn('⚠️ GEMINI_API_KEY is not configured. Text generation will not work.');
      return false;
    }

    genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });
    console.log('✅ Gemini AI initialized successfully');
    return true;
  } catch (error) {
    console.error('❌ Failed to initialize Gemini AI:', error.message);
    return false;
  }
};

// Initialize on module load
const isGeminiReady = initializeGemini();

/**
 * Generate text using Gemini API
 * POST /api/generate-text
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * 
 * Request Body:
 * {
 *   "clerkId": "user_2abc123",
 *   "prompt": "Write a short story about AI"
 * }
 */
export const generateText = async (req, res) => {
  try {
    // Check if Gemini is initialized
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured. Please contact support.',
      });
    }

    const { clerkId, prompt } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_TEXT_GENERATION) || 1;

    // Validate prompt
    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required',
        message: 'Please provide a prompt for text generation.',
      });
    }

    // Validate prompt length (max 10000 characters)
    if (prompt.length > 10000) {
      return res.status(400).json({
        success: false,
        error: 'Prompt too long',
        message: 'Prompt must be less than 10,000 characters.',
      });
    }

    // Credits already verified by verifyCredits middleware
    // req.userCredits contains current balance
    console.log(`🤖 Generating text for user ${clerkId} (${req.userCredits} credits available)`);

    // Call Gemini API
    console.log('📤 Sending request to Gemini API...');
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const generatedText = response.text();

    // Check if we got a valid response
    if (!generatedText) {
      throw new Error('No text generated from Gemini API');
    }

    console.log('✅ Text generated successfully');

    // Deduct credits AFTER successful generation
    const updatedUser = await deductCredits(clerkId, creditCost);

    console.log(`💰 Deducted ${creditCost} credit(s). Remaining: ${updatedUser.credit_balance}`);

    // Return success response
    res.status(200).json({
      success: true,
      data: {
        generatedText,
        prompt,
        model: 'gemini-pro',
        timestamp: new Date().toISOString(),
      },
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });
  } catch (error) {
    console.error('❌ Error generating text:', error.message);

    // Handle specific Gemini API errors
    if (error.message?.includes('API key')) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API Key',
        message: 'Gemini API key is invalid. Please contact support.',
      });
    }

    if (error.message?.includes('quota')) {
      return res.status(429).json({
        success: false,
        error: 'Rate Limit Exceeded',
        message: 'API quota exceeded. Please try again later.',
      });
    }

    if (error.message?.includes('safety')) {
      return res.status(400).json({
        success: false,
        error: 'Content Blocked',
        message: 'Your prompt was blocked by safety filters. Please try a different prompt.',
      });
    }

    // Handle credit deduction errors
    if (error.message === 'Insufficient credits') {
      return res.status(402).json({
        success: false,
        error: 'Insufficient Credits',
        message: 'You do not have enough credits. Please purchase more.',
      });
    }

    // Generic error
    res.status(500).json({
      success: false,
      error: 'Text Generation Failed',
      message: 'An error occurred while generating text. Please try again.',
    });
  }
};

/**
 * Generate professional blog article using Gemini API
 * POST /api/generate-article
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * 
 * Request Body:
 * {
 *   "clerkId": "user_2abc123",
 *   "prompt": "The future of AI in gaming"
 * }
 */
export const generateArticle = async (req, res) => {
  try {
    // Check if Gemini is initialized
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured. Please contact support.',
      });
    }

    const { clerkId, prompt } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_TEXT_GENERATION) || 1;

    // Validate prompt
    if (!prompt || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required',
        message: 'Please provide a topic for article generation.',
      });
    }

    // Validate prompt length
    if (prompt.length > 500) {
      return res.status(400).json({
        success: false,
        error: 'Prompt too long',
        message: 'Article topic must be less than 500 characters.',
      });
    }

    // Credits already verified by verifyCredits middleware
    console.log(`📝 Generating article for user ${clerkId} (${req.userCredits} credits available)`);

    // Create professional article prompt
    const articlePrompt = `Write a professional, well-structured blog article about: ${prompt}

Please include:
- An engaging introduction
- 3-4 main sections with subheadings
- Detailed explanations with examples
- A conclusion
- Make it informative and easy to read
- Length: 800-1000 words`;

    // Call Gemini API
    console.log('📤 Sending article request to Gemini API...');
    const result = await model.generateContent(articlePrompt);
    const response = await result.response;
    const generatedArticle = response.text();

    // Check if we got a valid response
    if (!generatedArticle) {
      throw new Error('No article generated from Gemini API');
    }

    console.log('✅ Article generated successfully');

    // Deduct credits AFTER successful generation
    const updatedUser = await deductCredits(clerkId, creditCost);

    console.log(`💰 Deducted ${creditCost} credit(s). Remaining: ${updatedUser.credit_balance}`);

    // Return success response
    res.status(200).json({
      success: true,
      content: generatedArticle,
      creditsRemaining: updatedUser.credit_balance,
      data: {
        article: generatedArticle,
        topic: prompt,
        model: 'gemini-pro',
        timestamp: new Date().toISOString(),
      },
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });
  } catch (error) {
    console.error('❌ Error generating article:', error.message);

    // Handle specific Gemini API errors
    if (error.message?.includes('API key')) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API Key',
        message: 'Gemini API key is invalid. Please contact support.',
      });
    }

    if (error.message?.includes('quota')) {
      return res.status(429).json({
        success: false,
        error: 'Rate Limit Exceeded',
        message: 'API quota exceeded. Please try again later.',
      });
    }

    if (error.message?.includes('safety')) {
      return res.status(400).json({
        success: false,
        error: 'Content Blocked',
        message: 'Your topic was blocked by safety filters. Please try a different topic.',
      });
    }

    // Handle credit deduction errors
    if (error.message === 'Insufficient credits') {
      return res.status(402).json({
        success: false,
        error: 'Insufficient Credits',
        message: 'You do not have enough credits. Please purchase more.',
      });
    }

    // Generic error
    res.status(500).json({
      success: false,
      error: 'Article Generation Failed',
      message: 'An error occurred while generating the article. Please try again.',
    });
  }
};

/**
 * Humanize AI-generated text
 * POST /api/humanize-text
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * 
 * Request Body:
 * {
 *   "clerkId": "user_2abc123",
 *   "text": "AI-generated text to humanize"
 * }
 */
export const humanizeText = async (req, res) => {
  try {
    // Check if Gemini is initialized
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured. Please contact support.',
      });
    }

    const { clerkId, text } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_HUMANIZE) || 1;

    // Validate text
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
        message: 'Please provide text to humanize.',
      });
    }

    // Validate text length (max 5000 characters)
    if (text.length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Text too long',
        message: 'Text must be less than 5,000 characters.',
      });
    }

    // Credits already verified by verifyCredits middleware
    console.log(`🎯 Humanizing text for user ${clerkId} (${req.userCredits} credits available)`);

    // Create humanization prompt
    const humanizePrompt = `You are an expert content humanizer. Your task is to rewrite the following AI-generated text to make it sound more natural, human-written, and undetectable by AI detection tools.

IMPORTANT GUIDELINES:
1. Vary sentence structure - mix short and long sentences
2. Add natural imperfections - occasional contractions, colloquialisms
3. Use conversational tone where appropriate
4. Remove repetitive AI patterns and phrases
5. Add personal touches and opinions
6. Use active voice more than passive
7. Include transitional phrases naturally
8. Make it engaging and authentic
9. Preserve the core message and facts
10. Keep the same approximate length

TEXT TO HUMANIZE:
${text}

HUMANIZED VERSION (write ONLY the humanized text, no explanations):`;

    // Call Gemini API
    console.log('📤 Sending humanization request to Gemini API...');
    const result = await model.generateContent(humanizePrompt);
    const response = await result.response;
    const humanizedText = response.text();

    // Check if we got a valid response
    if (!humanizedText) {
      throw new Error('No humanized text generated from Gemini API');
    }

    console.log('✅ Text humanized successfully');

    // Deduct credits AFTER successful humanization
    const updatedUser = await deductCredits(clerkId, creditCost);

    console.log(`💰 Deducted ${creditCost} credit(s). Remaining: ${updatedUser.credit_balance}`);

    // Return success response
    res.status(200).json({
      success: true,
      originalText: text,
      humanizedText: humanizedText.trim(),
      creditsRemaining: updatedUser.credit_balance,
      data: {
        original: text,
        humanized: humanizedText.trim(),
        originalLength: text.length,
        humanizedLength: humanizedText.trim().length,
        timestamp: new Date().toISOString(),
      },
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });
  } catch (error) {
    console.error('❌ Error humanizing text:', error.message);

    // Handle specific Gemini API errors
    if (error.message?.includes('API key')) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API Key',
        message: 'Gemini API key is invalid. Please contact support.',
      });
    }

    if (error.message?.includes('quota')) {
      return res.status(429).json({
        success: false,
        error: 'Rate Limit Exceeded',
        message: 'API quota exceeded. Please try again later.',
      });
    }

    if (error.message?.includes('safety')) {
      return res.status(400).json({
        success: false,
        error: 'Content Blocked',
        message: 'Your text was blocked by safety filters. Please try different content.',
      });
    }

    // Handle credit deduction errors
    if (error.message === 'Insufficient credits') {
      return res.status(402).json({
        success: false,
        error: 'Insufficient Credits',
        message: 'You do not have enough credits. Please purchase more.',
      });
    }

    // Generic error
    res.status(500).json({
      success: false,
      error: 'Humanization Failed',
      message: 'An error occurred while humanizing text. Please try again.',
    });
  }
};

export default generateText;

/**
 * Optimize content for SEO
 * POST /api/optimize-seo
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const optimizeSEO = async (req, res) => {
  try {
    // Check if Gemini is initialized
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured. Please contact support.',
      });
    }

    const { clerkId, text, keyword } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_SEO) || 2;

    // Validate inputs
    if (!text || !keyword) {
      return res.status(400).json({
        success: false,
        error: 'Missing Requirements',
        message: 'Please provide both text and a target keyword.',
      });
    }

    if (text.length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Text too long',
        message: 'Text must be less than 5,000 characters.',
      });
    }

    console.log(`🔍 Optimizing SEO for user ${clerkId} (${req.userCredits} credits available)`);

    const seoPrompt = `Analyze the following text for SEO optimization focusing on the keyword: "${keyword}".
    
    Provide the output in valid JSON format ONLY with the following structure:
    {
      "score": number (0-100),
      "density": "percentage string",
      "suggestions": ["string array of actionable improvements"],
      "goodPoints": ["string array of what is done well"],
      "metaDescription": "suggested meta description under 160 chars",
      "titleSuggestion": "suggested SEO-friendly title"
    }

    TEXT TO ANALYZE:
    ${text}`;

    console.log('📤 Sending SEO request to Gemini API...');
    const result = await model.generateContent(seoPrompt);
    const response = await result.response;
    let analysisText = response.text();
    
    // Clean up markdown code blocks if present
    analysisText = analysisText.replace(/```json/g, '').replace(/```/g, '').trim();
    const analysis = JSON.parse(analysisText);

    console.log('✅ SEO analysis complete');

    const updatedUser = await deductCredits(clerkId, creditCost);

    res.status(200).json({
      success: true,
      analysis,
      creditsRemaining: updatedUser.credit_balance,
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });

  } catch (error) {
    console.error('❌ Error optimizing SEO:', error.message);
    res.status(500).json({
      success: false,
      error: 'SEO Optimization Failed',
      message: 'Failed to analyze content. Please try again.',
    });
  }
};

/**
 * Check grammar and style
 * POST /api/check-grammar
 */
export const checkGrammar = async (req, res) => {
  try {
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured.',
      });
    }

    const { clerkId, text } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_GRAMMAR) || 1;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
        message: 'Please provide text to check.',
      });
    }

    console.log(`✍️ Checking grammar for user ${clerkId}`);

    const grammarPrompt = `Check the following text for grammar, spelling, punctuation, and style errors.
    
    Provide the output in valid JSON format ONLY with the following structure:
    {
      "correctedText": "the fully corrected version of the text",
      "errors": [
        {
          "type": "Grammar|Spelling|Style|Punctuation",
          "original": "text with error",
          "suggestion": "correction",
          "explanation": "why this is an error"
        }
      ],
      "score": number (0-100 based on quality)
    }

    TEXT TO CHECK:
    ${text}`;

    console.log('📤 Sending grammar request to Gemini API...');
    const result = await model.generateContent(grammarPrompt);
    const response = await result.response;
    let resultText = response.text();
    
    // Clean up markdown code blocks
    resultText = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    const grammarResult = JSON.parse(resultText);

    console.log('✅ Grammar check complete');

    const updatedUser = await deductCredits(clerkId, creditCost);

    res.status(200).json({
      success: true,
      result: grammarResult,
      creditsRemaining: updatedUser.credit_balance,
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });

  } catch (error) {
    console.error('❌ Error checking grammar:', error.message);
    res.status(500).json({
      success: false,
      error: 'Grammar Check Failed',
      message: 'Failed to check grammar. Please try again.',
    });
  }
};

/**
 * Paraphrase content
 * POST /api/paraphrase
 */
export const paraphraseContent = async (req, res) => {
  try {
    if (!isGeminiReady || !model) {
      return res.status(503).json({
        success: false,
        error: 'Service Unavailable',
        message: 'Gemini API is not configured.',
      });
    }

    const { clerkId, text, tone } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_PARAPHRASE) || 1;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
        message: 'Please provide text to paraphrase.',
      });
    }

    console.log(`🔄 Paraphrasing for user ${clerkId} with tone: ${tone}`);

    const paraphrasePrompt = `Rewrite the following text using a ${tone || 'professional'} tone.
    The meaning should remain the same but use different words and sentence structures.
    Return ONLY the paraphrased text, no explanations.

    TEXT TO PARAPHRASE:
    ${text}`;

    console.log('📤 Sending paraphrase request to Gemini API...');
    const result = await model.generateContent(paraphrasePrompt);
    const response = await result.response;
    const paraphrasedText = response.text();

    console.log('✅ Paraphrasing complete');

    const updatedUser = await deductCredits(clerkId, creditCost);

    res.status(200).json({
      success: true,
      paraphrasedText: paraphrasedText.trim(),
      creditsRemaining: updatedUser.credit_balance,
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });

  } catch (error) {
    console.error('❌ Error paraphrasing:', error.message);
    res.status(500).json({
      success: false,
      error: 'Paraphrasing Failed',
      message: 'Failed to paraphrase text. Please try again.',
    });
  }
};

