import { callGemini, callGeminiJSON, logAIUsage } from '../services/aiService.js';
import { Intelligence } from '../models/intelligenceModel.js';
import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const analyzeCsvHeaders = async (req, res) => {
    try {
        const { headers, sampleRows } = req.body;
        const tenantId = req.user.tenant_id;

        const systemInstruction = `You are a data migration assistant for Gatherly, a church management platform. 
        Gatherly has these standard member fields: firstName, lastName, email, phone, gender, department.
        Analyze the provided CSV headers and sample data to suggest the best mapping.`;

        const prompt = `CSV Headers: ${JSON.stringify(headers)}
        Sample Data: ${JSON.stringify(sampleRows || [])}
        
        Return a JSON object where keys are Gatherly fields and values are the matching CSV headers.
        Example: {"firstName": "First Name", "email": "Email Address"}`;

        const mapping = await callGeminiJSON(prompt, systemInstruction);
        await logAIUsage(tenantId, req.user.id, 'csv-analyze');
        
        return sendSuccess(res, mapping);
    } catch (error) {
        console.error('Analyze CSV headers error:', error);
        return sendError(res, error.message, 500);
    }
};

export const generateInviteMessage = async (req, res) => {
    try {
        const { role, email } = req.body;
        const tenantId = req.user.tenant_id;
        const [tenantRows] = await db.query('SELECT name FROM tenants WHERE id = ?', [tenantId]);
        const tenant = tenantRows[0];

        const systemInstruction = `You are a helpful church administrator. Write a warm, professional, and concise invitation message (2-3 sentences) for a new leader joining the platform.`;

        const prompt = `Organization: ${tenant.name}
        Invited Role: ${role}
        
        Generate a warm message explaining that they've been invited to lead and how Gatherly will help them.`;

        const message = await callGemini(prompt, systemInstruction);
        await logAIUsage(tenantId, req.user.id, 'invite-message');
        
        return sendSuccess(res, { message: message.trim() });
    } catch (error) {
        console.error('Generate invite message error:', error);
        return sendError(res, error.message, 500);
    }
};

export const getAttendanceSummary = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const [stats, trends] = await Promise.all([
            Intelligence.getGrowthPrediction(tenantId),
            Intelligence.getAttendanceTrends(tenantId)
        ]);

        const systemInstruction = `You are a ministry growth consultant. Summarize church attendance trends in a helpful, encouraging tone. Focus on actionable insights.`;

        const prompt = `Current Base: ${stats.active_base} members
        Weekly Attendance: ${stats.weekly_active}
        Recent Trends: ${JSON.stringify(trends)}
        
        Provide a 3-sentence executive summary of current engagement.`;

        const summary = await callGemini(prompt, systemInstruction);
        await logAIUsage(tenantId, req.user.id, 'attendance-summary');
        
        return sendSuccess(res, { summary: summary.trim() });
    } catch (error) {
        console.error('Get attendance summary error:', error);
        return sendError(res, error.message, 500);
    }
};

export const getMonthlyReport = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const [stats, financials, tenantRows] = await Promise.all([
            Intelligence.getGrowthPrediction(tenantId),
            Intelligence.getFinancialAnalytics(tenantId),
            db.query('SELECT name FROM tenants WHERE id = ?', [tenantId])
        ]);
        const tenant = tenantRows[0][0];

        const systemInstruction = `You are a professional executive assistant. Generate a structured Monthly Performance Report for a church organization. Use Markdown formatting.`;

        const prompt = `Organization: ${tenant.name}
        Month: ${new Date().toLocaleString('default', { month: 'long' })} ${new Date().getFullYear()}
        Growth Stats: ${JSON.stringify(stats)}
        Financial Trends: ${JSON.stringify(financials.trends)}
        
        Include sections for: Executive Summary, Membership Growth, Financial Health, and Key Recommendations.`;

        const report = await callGemini(prompt, systemInstruction);
        await logAIUsage(tenantId, req.user.id, 'monthly-report');
        
        return sendSuccess(res, { report: report.trim() });
    } catch (error) {
        console.error('Get monthly report error:', error);
        return sendError(res, error.message, 500);
    }
};
