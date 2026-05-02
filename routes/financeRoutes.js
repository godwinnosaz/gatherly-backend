import express from 'express';
import {
    recordTransaction,
    getTransactions,
    getSummary,
    getCategories,
    createCategory
} from '../controllers/financeController.js';
import { authenticate, authorize } from '../middleware/auth.js';

import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.post('/', authorize(['super_admin', 'pastor', 'fellowship_admin']), recordTransaction);
router.post('/transactions', authorize(['super_admin', 'pastor', 'fellowship_admin']), recordTransaction);
router.get('/', authorize(['super_admin', 'pastor']), getTransactions);
router.get('/transactions', authorize(['super_admin', 'pastor']), getTransactions);
router.get('/summary', authorize(['super_admin', 'pastor']), getSummary);
router.get('/categories', authorize(['super_admin', 'pastor']), getCategories);
router.post('/categories', authorize(['super_admin', 'pastor']), createCategory);

export default router;
