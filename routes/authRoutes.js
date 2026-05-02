import express from 'express';
import { register, login, getMe, verifyInvite, acceptInvite } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

import { tenantIsolation } from '../middleware/tenant.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', authenticate, tenantIsolation, getMe);
router.get('/verify-invite/:token', verifyInvite);
router.post('/accept-invite', acceptInvite);

export default router;
