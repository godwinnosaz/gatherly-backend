import express from 'express';
import { 
    analyzeCsvHeaders, 
    generateInviteMessage, 
    getAttendanceSummary, 
    getMonthlyReport 
} from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';

import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.post('/csv-analyze', analyzeCsvHeaders);
router.post('/generate-invite-message', generateInviteMessage);
router.post('/attendance-summary', getAttendanceSummary);
router.post('/monthly-report', getMonthlyReport);

export default router;
