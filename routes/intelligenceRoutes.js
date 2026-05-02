import express from 'express';
import { getLeadershipCommandCenter, getFinancialIntelligence } from '../controllers/intelligenceController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

// Main Command Center logic
router.get('/command-center', authorize(['super_admin', 'pastor', 'fellowship_admin']), getLeadershipCommandCenter);

// Detailed Financial Intelligence
router.get('/finance', authorize(['super_admin', 'pastor']), getFinancialIntelligence);

export default router;
