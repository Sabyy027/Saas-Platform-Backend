/**
 * Webhook Routes
 * Routes for handling Clerk webhooks
 */

import express from 'express';
import { handleClerkWebhook } from '../controllers/webhookController.js';

const router = express.Router();

/**
 * POST /api/webhooks/clerk
 * Handle Clerk webhook events
 * 
 * Note: This route uses raw body parser for signature verification
 * The raw body parser is configured in server.js
 */
router.post('/clerk', handleClerkWebhook);

export default router;
