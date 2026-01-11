import { deductCredits } from '../models/userModel.js';

/**
 * Check text for plagiarism (Simulated for MVP)
 * POST /api/check-plagiarism
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const checkPlagiarism = async (req, res) => {
  try {
    const { clerkId, text } = req.body;
    const creditCost = parseInt(process.env.CREDIT_COST_PLAGIARISM) || 2;

    // Validate text
    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Text is required',
        message: 'Please provide text to check for plagiarism.',
      });
    }

    // Credits already verified by verifyCredits middleware
    console.log(`🔍 Checking plagiarism for user ${clerkId} (${req.userCredits} credits available)`);

    // SIMULATED PLAGIARISM CHECK
    // In a real app, this would call Copyscape or Google Custom Search API
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Calculate a random "similarity score" (mostly low to simulate unique content)
    // 70% chance of 0% plagiarism
    // 20% chance of 1-5% plagiarism
    // 10% chance of 15-30% plagiarism (accidental structure match)
    const random = Math.random();
    let score = 0;
    let matches = [];

    if (random > 0.9) {
      score = Math.floor(Math.random() * 15) + 15; // 15-30%
      matches = [
        {
          url: 'https://example-blog.com/similar-article',
          similarity: Math.floor(score * 0.6),
          text: '...found similar concepts regarding this topic...'
        },
        {
          url: 'https://wikipedia.org/wiki/Topic',
          similarity: Math.floor(score * 0.4),
          text: '...common knowledge facts matches...'
        }
      ];
    } else if (random > 0.7) {
      score = Math.floor(Math.random() * 5) + 1; // 1-5%
      matches = [
        {
          url: 'https://another-site.com',
          similarity: score,
          text: '...common phrase match...'
        }
      ];
    }

    console.log(`✅ Plagiarism check complete. Score: ${score}%`);

    // Deduct credits
    const updatedUser = await deductCredits(clerkId, creditCost);
    console.log(`💰 Deducted ${creditCost} credit(s). Remaining: ${updatedUser.credit_balance}`);

    res.status(200).json({
      success: true,
      score: score,
      status: score === 0 ? 'Unique' : score < 10 ? 'Low Similarity' : 'High Similarity',
      matches: matches,
      creditsRemaining: updatedUser.credit_balance,
      credits: {
        used: creditCost,
        remaining: updatedUser.credit_balance,
      },
    });

  } catch (error) {
    console.error('❌ Error checking plagiarism:', error.message);
    res.status(500).json({
      success: false,
      error: 'Plagiarism Check Failed',
      message: 'An error occurred while checking plagiarism. Please try again.',
    });
  }
};
