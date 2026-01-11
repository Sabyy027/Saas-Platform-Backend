/**
 * User Database Operations
 * All CRUD operations for the users table
 * Uses async/await with try/catch for error handling
 */

import { query, getClient } from '../config/database.js';

/**
 * Create a new user in the database
 * Called when a user signs up via Clerk
 * 
 * @param {Object} userData - User data from Clerk
 * @param {string} userData.clerkId - Clerk user ID
 * @param {string} userData.email - User email
 * @param {string} userData.firstName - User first name
 * @param {string} userData.lastName - User last name
 * @param {string} userData.photoUrl - User photo URL
 * @returns {Promise<Object>} - Created user object
 */
export const createUser = async (userData) => {
  const { clerkId, email, firstName, lastName, photoUrl } = userData;

  try {
    const queryText = `
      INSERT INTO users (clerk_id, email, first_name, last_name, photo_url)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const values = [clerkId, email, firstName, lastName, photoUrl];
    const result = await query(queryText, values);

    console.log('✅ User created successfully:', result.rows[0].clerk_id);
    return result.rows[0];
  } catch (error) {
    console.error('❌ Error creating user:', error.message);
    
    // Handle duplicate email error
    if (error.code === '23505') {
      throw new Error('User with this email already exists');
    }
    
    throw error;
  }
};

/**
 * Get user by Clerk ID
 * 
 * @param {string} clerkId - Clerk user ID
 * @returns {Promise<Object|null>} - User object or null if not found
 */
export const getUserByClerkId = async (clerkId) => {
  try {
    const queryText = `
      SELECT * FROM users
      WHERE clerk_id = $1
    `;

    const result = await query(queryText, [clerkId]);

    if (result.rows.length === 0) {
      console.log('⚠️ User not found:', clerkId);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('❌ Error getting user by Clerk ID:', error.message);
    throw error;
  }
};

/**
 * Get user by email
 * 
 * @param {string} email - User email
 * @returns {Promise<Object|null>} - User object or null if not found
 */
export const getUserByEmail = async (email) => {
  try {
    const queryText = `
      SELECT * FROM users
      WHERE email = $1
    `;

    const result = await query(queryText, [email]);

    if (result.rows.length === 0) {
      console.log('⚠️ User not found:', email);
      return null;
    }

    return result.rows[0];
  } catch (error) {
    console.error('❌ Error getting user by email:', error.message);
    throw error;
  }
};

/**
 * Update user profile information
 * 
 * @param {string} clerkId - Clerk user ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} - Updated user object
 */
export const updateUser = async (clerkId, updates) => {
  try {
    const allowedFields = ['email', 'first_name', 'last_name', 'photo_url'];
    const updateFields = [];
    const values = [];
    let paramCount = 1;

    // Build dynamic update query
    for (const [key, value] of Object.entries(updates)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      
      if (allowedFields.includes(snakeKey)) {
        updateFields.push(`${snakeKey} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    }

    if (updateFields.length === 0) {
      throw new Error('No valid fields to update');
    }

    values.push(clerkId);

    const queryText = `
      UPDATE users
      SET ${updateFields.join(', ')}
      WHERE clerk_id = $${paramCount}
      RETURNING *
    `;

    const result = await query(queryText, values);

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    console.log('✅ User updated successfully:', clerkId);
    return result.rows[0];
  } catch (error) {
    console.error('❌ Error updating user:', error.message);
    throw error;
  }
};

export const getUserCredits = async (clerkId) => {
  try {
    // DEBUG: Log the exact clerkId being queried
    console.log('🔍 DEBUG: Querying for clerkId:', JSON.stringify(clerkId));
    console.log('🔍 DEBUG: clerkId length:', clerkId?.length);
    console.log('🔍 DEBUG: clerkId type:', typeof clerkId);
    
    const queryText = `
      SELECT credit_balance FROM users
      WHERE clerk_id = $1
    `;

    const result = await query(queryText, [clerkId]);

    console.log('🔍 DEBUG: Query returned rows:', result.rows.length);
    if (result.rows.length > 0) {
      console.log('🔍 DEBUG: Found user with balance:', result.rows[0].credit_balance);
    }

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return result.rows[0].credit_balance;
  } catch (error) {
    console.error('❌ Error getting user credits:', error.message);
    throw error;
  }
};

/**
 * Deduct credits from user's balance
 * Used when user consumes AI features
 * 
 * @param {string} clerkId - Clerk user ID
 * @param {number} amount - Amount of credits to deduct
 * @returns {Promise<Object>} - Updated user object with new balance
 */
export const deductCredits = async (clerkId, amount) => {
  const client = await getClient();

  try {
    // Start transaction
    await client.query('BEGIN');

    // Get current balance with row lock
    const getCurrentBalance = `
      SELECT credit_balance FROM users
      WHERE clerk_id = $1
      FOR UPDATE
    `;

    const currentResult = await client.query(getCurrentBalance, [clerkId]);

    if (currentResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const currentBalance = currentResult.rows[0].credit_balance;

    // Check if user has enough credits
    if (currentBalance < amount) {
      throw new Error('Insufficient credits');
    }

    // Deduct credits
    const updateQuery = `
      UPDATE users
      SET credit_balance = credit_balance - $1
      WHERE clerk_id = $2
      RETURNING *
    `;

    const result = await client.query(updateQuery, [amount, clerkId]);

    // Commit transaction
    await client.query('COMMIT');

    console.log(`✅ Deducted ${amount} credits from user ${clerkId}. New balance: ${result.rows[0].credit_balance}`);
    return result.rows[0];
  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    console.error('❌ Error deducting credits:', error.message);
    throw error;
  } finally {
    // Release client back to pool
    client.release();
  }
};

/**
 * Add credits to user's balance
 * Used for purchases, promotions, or refunds
 * 
 * @param {string} clerkId - Clerk user ID
 * @param {number} amount - Amount of credits to add
 * @returns {Promise<Object>} - Updated user object with new balance
 */
export const addCredits = async (clerkId, amount) => {
  try {
    const queryText = `
      UPDATE users
      SET credit_balance = credit_balance + $1
      WHERE clerk_id = $2
      RETURNING *
    `;

    const result = await query(queryText, [amount, clerkId]);

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    console.log(`✅ Added ${amount} credits to user ${clerkId}. New balance: ${result.rows[0].credit_balance}`);
    return result.rows[0];
  } catch (error) {
    console.error('❌ Error adding credits:', error.message);
    throw error;
  }
};

/**
 * Delete a user from the database
 * Called when a user deletes their account in Clerk
 * 
 * @param {string} clerkId - Clerk user ID
 * @returns {Promise<boolean>} - True if deleted successfully
 */
export const deleteUser = async (clerkId) => {
  try {
    const queryText = `
      DELETE FROM users
      WHERE clerk_id = $1
      RETURNING clerk_id
    `;

    const result = await query(queryText, [clerkId]);

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    console.log('✅ User deleted successfully:', clerkId);
    return true;
  } catch (error) {
    console.error('❌ Error deleting user:', error.message);
    throw error;
  }
};

/**
 * Get all users (for admin purposes)
 * 
 * @param {number} limit - Maximum number of users to return
 * @param {number} offset - Number of users to skip
 * @returns {Promise<Array>} - Array of user objects
 */
export const getAllUsers = async (limit = 50, offset = 0) => {
  try {
    const queryText = `
      SELECT * FROM users
      ORDER BY created_at DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await query(queryText, [limit, offset]);
    return result.rows;
  } catch (error) {
    console.error('❌ Error getting all users:', error.message);
    throw error;
  }
};

/**
 * Get total user count
 * 
 * @returns {Promise<number>} - Total number of users
 */
export const getUserCount = async () => {
  try {
    const queryText = `
      SELECT COUNT(*) as count FROM users
    `;

    const result = await query(queryText);
    return parseInt(result.rows[0].count);
  } catch (error) {
    console.error('❌ Error getting user count:', error.message);
    throw error;
  }
};

/**
 * Check if user has sufficient credits
 * 
 * @param {string} clerkId - Clerk user ID
 * @param {number} requiredAmount - Required credit amount
 * @returns {Promise<boolean>} - True if user has enough credits
 */
export const hasEnoughCredits = async (clerkId, requiredAmount) => {
  try {
    const currentBalance = await getUserCredits(clerkId);
    return currentBalance >= requiredAmount;
  } catch (error) {
    console.error('❌ Error checking credits:', error.message);
    throw error;
  }
};
