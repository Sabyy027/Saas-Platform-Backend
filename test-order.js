import Razorpay from 'razorpay';
import 'dotenv/config';

console.log('--- Razorpay Diagnostic ---');
console.log('KEY_ID:', process.env.RAZORPAY_KEY_ID ? 'Present' : 'Missing');
console.log('KEY_SECRET:', process.env.RAZORPAY_KEY_SECRET ? 'Present' : 'Missing');

if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.error('❌ Keys are missing. Check .env file.');
  process.exit(1);
}

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function testOrder() {
  try {
    console.log('Attempting to create order...');
    const order = await razorpay.orders.create({
      amount: 50000, // 500 INR
      currency: 'INR',
      receipt: 'test_receipt_001',
    });
    console.log('✅ Order created successfully:', order.id);
  } catch (error) {
    console.error('❌ Failed to create. Error:', error);
  }
}

testOrder();
