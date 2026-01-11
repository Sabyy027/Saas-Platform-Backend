/**
 * Credit Verification Middleware
 * Verifies user has sufficient credits before allowing AI feature access
 */

import { getUserCredits } from '../models/userModel.js';

/**
 * Verify user has credits available
 * Checks if user's credit balance > 0
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 * 
 * Usage:
 * router.post('/api/ai/generate', verifyCredits, generateHandler);
 */
export const verifyCredits = async (req, res, next) => {
  try {
    // Extract clerkId from request body
    const { clerkId } = req.body;

    // Validate clerkId is provided
    if (!clerkId) {
      return res.status(400).json({
        success: false,
        error: 'Clerk ID is required',
      });
    }

    // Query database for user's credit balance
    const creditBalance = await getUserCredits(clerkId);

    // Check if user has credits
    if (creditBalance <= 0) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient Credits',
        message: 'You have run out of credits. Please purchase more to continue.',
        currentBalance: 0,
      });
    }

    // Attach credit balance to request for use in route handler
    req.userCredits = creditBalance;
    req.clerkId = clerkId;

    // User has credits, proceed to next middleware/handler
    next();
  } catch (error) {
    console.error('❌ Error verifying credits:', error.message);

    // Handle user not found error
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'User not found',
        message: 'Please sign up or sign in to continue.',
      });
    }

    // Handle other errors
    res.status(500).json({
      success: false,
      error: 'Failed to verify credits',
      message: 'An error occurred while checking your credit balance.',
    });
  }
};

/**
 * Verify user has specific amount of credits
 * Factory function to create middleware that checks for exact credit amount
 * 
 * @param {number} requiredCredits - Minimum credits required
 * @returns {Function} - Express middleware function
 * 
 * Usage:
 * router.post('/api/ai/image', verifyMinimumCredits(3), generateImageHandler);
 */
export const verifyMinimumCredits = (requiredCredits) => {
  return async (req, res, next) => {
    try {
      const { clerkId } = req.body;

      if (!clerkId) {
        return res.status(400).json({
          success: false,
          error: 'Clerk ID is required',
        });
      }

      const creditBalance = await getUserCredits(clerkId);

      if (creditBalance < requiredCredits) {
        return res.status(403).json({
          success: false,
          error: 'Insufficient Credits',
          message: `This feature requires ${requiredCredits} credits. You have ${creditBalance} credits.`,
          required: requiredCredits,
          current: creditBalance,
          needed: requiredCredits - creditBalance,
        });
      }

      req.userCredits = creditBalance;
      req.clerkId = clerkId;
      next();
    } catch (error) {
      console.error('❌ Error verifying minimum credits:', error.message);

      if (error.message === 'User not found') {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to verify credits',
      });
    }
  };
};

export default verifyCredits;
