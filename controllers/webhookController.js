/**
 * Clerk Webhook Controller
 * Handles user sync events from Clerk
 */

import { Webhook } from 'svix';
import { createUser, updateUser, deleteUser } from '../models/userModel.js';

/**
 * Handle Clerk webhook events
 * Verifies signature and processes user events
 * 
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
export const handleClerkWebhook = async (req, res) => {
  try {
    // Get webhook secret from environment
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

    if (!webhookSecret) {
      console.error('❌ CLERK_WEBHOOK_SECRET is not set');
      return res.status(500).json({
        success: false,
        error: 'Webhook secret not configured',
      });
    }

    // Get Svix headers for signature verification
    const svixId = req.headers['svix-id'];
    const svixTimestamp = req.headers['svix-timestamp'];
    const svixSignature = req.headers['svix-signature'];

    // Verify all required headers are present
    if (!svixId || !svixTimestamp || !svixSignature) {
      console.error('❌ Missing Svix headers');
      return res.status(400).json({
        success: false,
        error: 'Missing webhook headers',
      });
    }

    // Create Svix webhook instance
    const wh = new Webhook(webhookSecret);

    let event;

    try {
      // Verify webhook signature
      // req.body should be raw body string for signature verification
      event = wh.verify(JSON.stringify(req.body), {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature,
      });
    } catch (err) {
      console.error('❌ Webhook signature verification failed:', err.message);
      return res.status(401).json({
        success: false,
        error: 'Invalid webhook signature',
      });
    }

    // Extract event type and data
    const { type, data } = event;

    console.log(`📥 Webhook received: ${type}`, {
      userId: data.id,
      email: data.email_addresses?.[0]?.email_address,
    });

    // Handle different event types
    switch (type) {
      case 'user.created':
        await handleUserCreated(data);
        break;

      case 'user.updated':
        await handleUserUpdated(data);
        break;

      case 'user.deleted':
        await handleUserDeleted(data);
        break;

      default:
        console.log(`⚠️ Unhandled webhook event type: ${type}`);
    }

    // Return success response
    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully',
    });
  } catch (error) {
    console.error('❌ Webhook processing error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Webhook processing failed',
    });
  }
};

/**
 * Handle user.created event
 * Creates new user in database with 5 free credits
 * 
 * @param {Object} data - Clerk user data
 */
const handleUserCreated = async (data) => {
  try {
    const userData = {
      clerkId: data.id,
      email: data.email_addresses?.[0]?.email_address,
      firstName: data.first_name || null,
      lastName: data.last_name || null,
      photoUrl: data.image_url || null,
    };

    // Validate required fields
    if (!userData.clerkId || !userData.email) {
      throw new Error('Missing required user data');
    }

    // Create user in database (will have 5 credits by default)
    const newUser = await createUser(userData);

    console.log(`✅ User created: ${newUser.clerk_id} with ${newUser.credit_balance} credits`);
  } catch (error) {
    console.error('❌ Error creating user:', error.message);
    throw error;
  }
};

/**
 * Handle user.updated event
 * Updates user profile in database
 * 
 * @param {Object} data - Clerk user data
 */
const handleUserUpdated = async (data) => {
  try {
    const updates = {
      email: data.email_addresses?.[0]?.email_address,
      firstName: data.first_name || null,
      lastName: data.last_name || null,
      photoUrl: data.image_url || null,
    };

    // Update user in database
    const updatedUser = await updateUser(data.id, updates);

    console.log(`✅ User updated: ${updatedUser.clerk_id}`);
  } catch (error) {
    console.error('❌ Error updating user:', error.message);
    throw error;
  }
};

/**
 * Handle user.deleted event
 * Removes user from database
 * 
 * @param {Object} data - Clerk user data
 */
const handleUserDeleted = async (data) => {
  try {
    // Delete user from database
    await deleteUser(data.id);

    console.log(`✅ User deleted: ${data.id}`);
  } catch (error) {
    console.error('❌ Error deleting user:', error.message);
    throw error;
  }
};
