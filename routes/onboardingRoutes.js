import express from 'express';
import { 
    getOnboardingStatus, 
    updateOrgSetup, 
    setupDepartments, 
    inviteLeaders,
    importMembers, 
    completeOnboarding,
    setupEvents
} from '../controllers/onboardingController.js';
import { authenticate } from '../middleware/auth.js';
import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.get('/status', getOnboardingStatus);
router.post('/church', updateOrgSetup);
router.post('/admin-profile', updateOrgSetup); // Can use same controller or split
router.post('/departments', setupDepartments);
router.post('/invite-leaders', inviteLeaders);
router.post('/import-members', importMembers);
router.post('/events', setupEvents);
router.post('/complete', completeOnboarding);

// Keep aliases for backward compatibility if any
router.post('/setup-org', updateOrgSetup);

export default router;
