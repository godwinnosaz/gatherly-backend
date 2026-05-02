import express from 'express';
import { 
    createMember, getMembers, getMemberById, updateMember, deleteMember,
    createDepartment, getDepartments, updateDepartment, deleteDepartment
} from '../controllers/memberController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { tenantIsolation, requireTenant } from '../middleware/tenant.js';

const router = express.Router();

// Apply auth and tenant context to all member routes
router.use(authenticate, tenantIsolation, requireTenant);

router.post('/', authorize(['super_admin', 'pastor', 'fellowship_admin']), createMember);
router.get('/', getMembers);
router.get('/:id', getMemberById);
router.put('/:id', authorize(['super_admin', 'pastor', 'fellowship_admin']), updateMember);
router.patch('/:id', authorize(['super_admin', 'pastor', 'fellowship_admin']), updateMember);
router.delete('/:id', authorize(['super_admin']), deleteMember);

// Departments
router.post('/departments', authorize(['super_admin', 'pastor']), createDepartment);
router.get('/departments', getDepartments);
router.put('/departments/:id', authorize(['super_admin', 'pastor']), updateDepartment);
router.delete('/departments/:id', authorize(['super_admin', 'pastor']), deleteDepartment);

export default router;
