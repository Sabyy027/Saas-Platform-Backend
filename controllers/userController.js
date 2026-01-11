/**
 * User Controller
 * Handles user-related API requests
 */

import {
  getUserByClerkId,
  getUserCredits,
  deductCredits,
  addCredits,
  hasEnoughCredits,
} from '../models/userModel.js';

/**
 * Get user by Clerk ID
 * GET /api/users/:clerkId
 */
export const getUser = async (req, res) => {
  try {
    const { clerkId } = req.params;

    if (!clerkId) {
      return res.status(400).json({
        success: false,
        error: 'Clerk ID is required',
      });
    }

    const user = await getUserByClerkId(clerkId);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error('❌ Error getting user:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to get user',
    });
  }
};

/**
 * Get user's credit balance
 * GET /api/users/:clerkId/credits
 */
export const getCredits = async (req, res) => {
  try {
    const { clerkId } = req.params;

    if (!clerkId) {
      return res.status(400).json({
        success: false,
        error: 'Clerk ID is required',
      });
    }

    const credits = await getUserCredits(clerkId);

    res.status(200).json({
      success: true,
      data: {
        clerkId,
        creditBalance: credits,
      },
    });
  } catch (error) {
    console.error('❌ Error getting credits:', error.message);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to get credits',
    });
  }
};

/**
 * Deduct credits from user's balance
 * POST /api/users/:clerkId/credits/deduct
 * Body: { amount: number }
 */
export const deductUserCredits = async (req, res) => {
  try {
    const { clerkId } = req.params;
    const { amount } = req.body;

    // Validate inputs
    if (!clerkId) {
      return res.status(400).json({
        success: false,
        error: 'Clerk ID is required',
      });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be a positive number',
      });
    }

    // Check if user has enough credits
    const hasCredits = await hasEnoughCredits(clerkId, amount);

    if (!hasCredits) {
      return res.status(402).json({
        success: false,
        error: 'Insufficient credits',
        message: 'Please purchase more credits to continue',
      });
    }

    // Deduct credits
    const updatedUser = await deductCredits(clerkId, amount);

    res.status(200).json({
      success: true,
      message: `${amount} credits deducted successfully`,
      data: {
        clerkId: updatedUser.clerk_id,
        creditBalance: updatedUser.credit_balance,
      },
    });
  } catch (error) {
    console.error('❌ Error deducting credits:', error.message);

    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    if (error.message === 'Insufficient credits') {
      return res.status(402).json({
        success: false,
        error: 'Insufficient credits',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to deduct credits',
    });
  }
};

/**
 * Add credits to user's balance
 * POST /api/users/:clerkId/credits/add
 * Body: { amount: number }
 */
export const addUserCredits = async (req, res) => {
  try {
    const { clerkId } = req.params;
    const { amount } = req.body;

    // Validate inputs
    if (!clerkId) {
      return res.status(400).json({
        success: false,
        error: 'Clerk ID is required',
      });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Amount must be a positive number',
      });
    }

    // Add credits
    const updatedUser = await addCredits(clerkId, amount);

    res.status(200).json({
      success: true,
      message: `${amount} credits added successfully`,
      data: {
        clerkId: updatedUser.clerk_id,
        creditBalance: updatedUser.credit_balance,
      },
    });
  } catch (error) {
    console.error('❌ Error adding credits:', error.message);

    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to add credits',
    });
  }
};
