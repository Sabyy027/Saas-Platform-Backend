import express from 'express';
import { verifyCredits } from '../middleware/verifyCredits.js';
import { generateText, generateArticle, humanizeText, optimizeSEO, checkGrammar, paraphraseContent } from '../controllers/geminiController.js';

const router = express.Router();

/**
 * POST /api/generate-text
 * Generate text using Google Gemini API
 * 
 * Requires: verifyCredits middleware
 * Cost: 1 credit
 */
router.post('/generate-text', verifyCredits, generateText);

/**
 * POST /api/generate-article
 * Generate professional blog article using Google Gemini API
 * 
 * Requires: verifyCredits middleware
 * Cost: 1 credit
 * 
 * Request Body:
 * {
 *   "clerkId": "user_2abc123",
 *   "prompt": "The future of AI in gaming"
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "content": "Full article text...",
 *   "creditsRemaining": 4,
 *   "data": {
 *     "article": "Full article text...",
 *     "topic": "The future of AI in gaming",
 *     "model": "gemini-pro",
 *     "timestamp": "2026-01-01T10:00:00.000Z"
 *   },
 *   "credits": {
 *     "used": 1,
 *     "remaining": 4
 *   }
 * }
 */
router.post('/generate-article', verifyCredits, generateArticle);

/**
 * POST /api/humanize-text
 * Humanize AI-generated text to make it sound more natural
 * 
 * Requires: verifyCredits middleware
 * Cost: 1 credit
 * 
 * Request Body:
 * {
 *   "clerkId": "user_2abc123",
 *   "text": "AI-generated text to humanize..."
 * }
 * 
 * Response:
 * {
 *   "success": true,
 *   "originalText": "...",
 *   "humanizedText": "...",
 *   "creditsRemaining": 3
 * }
 */
router.post('/humanize-text', verifyCredits, humanizeText);

/**
 * POST /api/check-plagiarism
 * Check text for plagiarism against web sources
 * 
 * Requires: verifyCredits middleware
 * Cost: 2 credits
 */
import { checkPlagiarism } from '../controllers/plagiarismController.js';
router.post('/check-plagiarism', verifyCredits, checkPlagiarism);

/**
 * POST /api/optimize-seo
 * Optimize content for search engines
 * Cost: 2 credits
 */
router.post('/optimize-seo', verifyCredits, optimizeSEO);

/**
 * POST /api/check-grammar
 * Check and correct grammar/style
 * Cost: 1 credit
 */
router.post('/check-grammar', verifyCredits, checkGrammar);

/**
 * POST /api/paraphrase
 * Rewrite content in different tones
 * Cost: 1 credit
 */
router.post('/paraphrase', verifyCredits, paraphraseContent);

export default router;
