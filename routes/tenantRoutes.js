import express from 'express';
import { getBranding } from '../controllers/tenantController.js';

const router = express.Router();

router.get('/branding', getBranding);

export default router;
