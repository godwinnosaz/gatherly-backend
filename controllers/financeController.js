import { Transaction, FundCategory } from '../models/financeModel.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const recordTransaction = async (req, res) => {
    try {
        const txId = await Transaction.create({
            ...req.body,
            tenant_id: req.user.tenant_id
        }, req.user.id);
        return sendSuccess(res, { id: txId }, 'Transaction recorded successfully', 201);
    } catch (error) {
        console.error('Finance error:', error);
        return sendError(res, 'Failed to record transaction', 500);
    }
};

export const getTransactions = async (req, res) => {
    try {
        const transactions = await Transaction.findAll(req.user.tenant_id, req.query);
        return sendSuccess(res, transactions);
    } catch (error) {
        console.error('Get transactions error:', error);
        return sendError(res, 'Failed to fetch transactions', 500);
    }
};

export const getSummary = async (req, res) => {
    try {
        const summary = await Transaction.getSummary(req.user.tenant_id);
        return sendSuccess(res, summary);
    } catch (error) {
        console.error('Get summary error:', error);
        return sendError(res, 'Failed to fetch summary', 500);
    }
};

export const getCategories = async (req, res) => {
    try {
        const categories = await FundCategory.findAll(req.user.tenant_id);
        return sendSuccess(res, categories);
    } catch (error) {
        console.error('Get categories error:', error);
        return sendError(res, 'Failed to fetch categories', 500);
    }
};

export const createCategory = async (req, res) => {
    try {
        const categoryId = await FundCategory.create({
            ...req.body,
            tenant_id: req.user.tenant_id
        });
        return sendSuccess(res, { id: categoryId }, 'Fund category created', 201);
    } catch (error) {
        console.error('Create category error:', error);
        return sendError(res, 'Failed to create category', 500);
    }
};
