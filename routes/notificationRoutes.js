import express from 'express';
import { 
    getNotifications, 
    markRead, 
    markAllRead, 
    getAnnouncements, 
    createAnnouncement 
} from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.get('/', getNotifications);
router.post('/:id/read', markRead);
router.post('/read-all', markAllRead);

router.get('/announcements', getAnnouncements);
router.post('/announcements', createAnnouncement);

export default router;
