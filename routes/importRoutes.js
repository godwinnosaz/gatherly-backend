import express from 'express';
import multer from 'multer';
import { 
    processImport, 
    uploadCsvMembers, 
    getImportHistory, 
    getImportErrors 
} from '../controllers/importController.js';
import { authenticate } from '../middleware/auth.js';

import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate, tenantIsolation, requireTenant);

router.post('/process', processImport);
router.post('/upload-csv', upload.single('file'), uploadCsvMembers);
router.get('/history', getImportHistory);
router.get('/history/:logId/errors', getImportErrors);

export default router;
