import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import db from '../config/db.js';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

/**
 * Log AI usage to database
 */
export const logAIUsage = async (tenantId, userId, feature, result) => {
    try {
        await db.query(`
            INSERT INTO ai_usage_logs (tenant_id, user_id, feature)
            VALUES (?, ?, ?)
        `, [tenantId, userId, feature]);
    } catch (error) {
        console.error('Error logging AI usage:', error);
    }
};

/**
 * Call Gemini with a structured prompt
 */
export const callGemini = async (prompt, systemInstruction = '') => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY is not configured in .env');
    }

    try {
        const fullPrompt = systemInstruction 
            ? `${systemInstruction}\n\nUser Request: ${prompt}`
            : prompt;

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        return response.text();
    } catch (error) {
        console.error('Gemini API Error:', error);
        throw error;
    }
};

/**
 * Generate a JSON response from Gemini
 */
export const callGeminiJSON = async (prompt, systemInstruction = '') => {
    const jsonInstruction = `${systemInstruction}\nIMPORTANT: Respond ONLY with a valid JSON object. Do not include markdown formatting or extra text.`;
    
    try {
        const text = await callGemini(prompt, jsonInstruction);
        // Clean the response in case it includes markdown code blocks
        const cleanedText = text.replace(/```json|```/g, '').trim();
        return JSON.parse(cleanedText);
    } catch (error) {
        console.error('Gemini JSON Parse Error:', error);
        throw new Error('Failed to generate structured AI response');
    }
};
