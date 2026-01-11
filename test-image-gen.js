import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const run = async () => {
  try {
    console.log('Testing gemini-2.0-flash-exp for image generation...');
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" });
    
    const result = await model.generateContent("Generate an image of a cute robot cat.");
    const response = await result.response;
    
    console.log('Response:', JSON.stringify(response, null, 2));
    
    // Check for candidates
    // Usually images come in parts
  } catch (err) {
    console.error('Error:', err);
  }
};

run();
