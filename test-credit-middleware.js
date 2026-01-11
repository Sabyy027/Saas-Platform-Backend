/**
 * Test Script for Credit Verification Middleware
 * Run with: node test-credit-middleware.js
 */

import { verifyCredits, verifyMinimumCredits } from './middleware/verifyCredits.js';

// Mock request and response objects
const createMockReq = (clerkId, credits) => ({
  body: { clerkId },
  userCredits: undefined,
  clerkId: undefined,
});

const createMockRes = () => {
  const res = {};
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.data = data;
    return res;
  };
  return res;
};

const mockNext = () => {
  console.log('✅ next() called - request allowed to proceed');
};

// Test scenarios
console.log('🧪 Testing Credit Verification Middleware\n');

// Test 1: Valid user with credits
console.log('Test 1: User with credits');
const req1 = createMockReq('user_2abc123');
const res1 = createMockRes();
await verifyCredits(req1, res1, mockNext);
console.log('');

// Test 2: Missing clerkId
console.log('Test 2: Missing clerkId');
const req2 = createMockReq(undefined);
const res2 = createMockRes();
await verifyCredits(req2, res2, mockNext);
console.log('Response:', res2.statusCode, res2.data);
console.log('');

// Test 3: Minimum credits check
console.log('Test 3: Minimum credits (requires 3)');
const req3 = createMockReq('user_2abc123');
const res3 = createMockRes();
const verifyThreeCredits = verifyMinimumCredits(3);
await verifyThreeCredits(req3, res3, mockNext);
console.log('');

console.log('✅ All tests completed!');
