import express from 'express';
import { checkInMember } from '../controllers/eventController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.get('/', (req, res) => res.send({ data: [] })); // Placeholder for summary
router.post('/sessions', authorize(['super_admin', 'pastor']), (req, res) => res.send({ message: 'Session created' }));
router.post('/mark', authorize(['super_admin', 'pastor', 'fellowship_admin']), checkInMember);
router.get('/summary', (req, res) => res.send({ data: {} }));

export default router;
