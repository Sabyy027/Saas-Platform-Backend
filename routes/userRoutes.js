/**
 * User Routes
 * API routes for user management
 */

import express from 'express';
import {
  getUser,
  getCredits,
  deductUserCredits,
  addUserCredits,
} from '../controllers/userController.js';

const router = express.Router();

/**
 * GET /api/users/:clerkId
 * Get user details by Clerk ID
 */
router.get('/:clerkId', getUser);

/**
 * GET /api/users/:clerkId/credits
 * Get user's credit balance
 */
router.get('/:clerkId/credits', getCredits);

/**
 * POST /api/users/:clerkId/credits/deduct
 * Deduct credits from user's balance
 * Body: { amount: number }
 */
router.post('/:clerkId/credits/deduct', deductUserCredits);

/**
 * POST /api/users/:clerkId/credits/add
 * Add credits to user's balance
 * Body: { amount: number }
 */
router.post('/:clerkId/credits/add', addUserCredits);

export default router;
