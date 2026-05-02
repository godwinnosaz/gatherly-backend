import express from 'express';
import { 
    createEvent, 
    updateEvent,
    getEvents, 
    rsvpEvent, 
    checkInMember, 
    getEventDetails 
} from '../controllers/eventController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

router.use(authenticate, tenantIsolation, requireTenant);

router.get('/', getEvents);
router.post('/', authorize(['super_admin', 'pastor', 'fellowship_admin']), createEvent);
router.get('/:id', getEventDetails);
router.put('/:id', authorize(['super_admin', 'pastor', 'fellowship_admin']), updateEvent);
router.delete('/:id', authorize(['super_admin', 'pastor']), (req, res) => res.send({ message: 'Deleted' }));

// RSVP and Check-in
router.post('/rsvp', rsvpEvent);
router.post('/check-in', checkInMember);

export default router;
