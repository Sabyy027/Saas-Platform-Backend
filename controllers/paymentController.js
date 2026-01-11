import Razorpay from 'razorpay';
import crypto from 'crypto';
import { addCredits, getUserByClerkId, createUser } from '../models/userModel.js';

// Initialize Razorpay lazily
const getRazorpay = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay credentials not found in environment variables');
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

/**
 * Create Razorpay Order
 * POST /api/payment/create-order
 */
export const createOrder = async (req, res) => {
  try {
    const { amount, currency = 'INR' } = req.body;


    if (!amount) {
      return res.status(400).json({ success: false, error: 'Amount is required' });
    }

    const options = {
      amount: amount * 100, // Razorpay works in smallest currency unit (paise)
      currency,
      receipt: `receipt_${Date.now()}`,
    };

    const order = await getRazorpay().orders.create(options);

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('Razorpay Order Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to create order', 
      details: error.message,
      env_check: process.env.RAZORPAY_KEY_ID ? 'Key Present' : 'Key Missing'
    });
  }
};

/**
 * Verify Razorpay Payment
 * POST /api/payment/verify
 */
export const verifyPayment = async (req, res) => {
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      clerkId,
      credits 
    } = req.body;

    const body = razorpay_order_id + '|' + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      // Payment Verified
      if (credits && clerkId) {
        // Ensure user exists (Fail-safe for missing webhooks)
        try {
          const user = await getUserByClerkId(clerkId);
          if (!user && req.body.userData) {
            console.log('⚠️ User missing during payment. Creating lazily:', clerkId);
            await createUser({
              clerkId,
              email: req.body.userData.email || '',
              firstName: req.body.userData.firstName || '',
              lastName: req.body.userData.lastName || '',
              photoUrl: req.body.userData.photoUrl || ''
            });
          }
        } catch (lazyError) {
          console.error('Lazy user creation error:', lazyError);
        }

        await addCredits(clerkId, parseInt(credits));
        console.log(`💰 Payment Verified: Added ${credits} credits to ${clerkId}`);
      }
      
      res.status(200).json({ success: true, message: 'Payment verified' });
    } else {
      res.status(400).json({ success: false, error: 'Invalid signature' });
    }
  } catch (error) {
    console.error('Verification Error:', error);
    res.status(500).json({ success: false, error: 'Payment verification failed' });
  }
};
