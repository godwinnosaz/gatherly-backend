import { Member } from '../models/memberModel.js';
import { Department } from '../models/coreModels.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const createMember = async (req, res) => {
    try {
        const memberId = await Member.create({ ...req.body, tenant_id: req.user.tenant_id });
        return sendSuccess(res, { id: memberId }, 'Member created successfully', 201);
    } catch (error) {
        console.error('Error creating member:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const getMembers = async (req, res) => {
    try {
        const { status, search } = req.query;
        const members = await Member.findAll(req.user.tenant_id, { status, search }, req.user);
        return sendSuccess(res, members);
    } catch (error) {
        console.error('Member fetch error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const getMemberById = async (req, res) => {
    try {
        const member = await Member.findById(req.params.id, req.user.tenant_id);
        if (!member) {
            return sendError(res, 'Member not found', 404);
        }
        return sendSuccess(res, member);
    } catch (error) {
        console.error('Get member by id error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const updateMember = async (req, res) => {
    try {
        const affectedRows = await Member.update(req.params.id, req.user.tenant_id, req.body);
        if (affectedRows === 0) {
            return sendError(res, 'Member not found or no changes made', 404);
        }
        return sendSuccess(res, {}, 'Member updated successfully');
    } catch (error) {
        console.error('Update member error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const deleteMember = async (req, res) => {
    try {
        const affectedRows = await Member.delete(req.params.id, req.user.tenant_id);
        if (affectedRows === 0) {
            return sendError(res, 'Member not found', 404);
        }
        return sendSuccess(res, {}, 'Member deleted successfully');
    } catch (error) {
        console.error('Delete member error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

// Department Actions
export const createDepartment = async (req, res) => {
    try {
        const deptId = await Department.create({ ...req.body, tenant_id: req.user.tenant_id });
        return sendSuccess(res, { id: deptId }, 'Department created successfully', 201);
    } catch (error) {
        console.error('Create department error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const getDepartments = async (req, res) => {
    try {
        const departments = await Department.findAll(req.user.tenant_id);
        return sendSuccess(res, departments);
    } catch (error) {
        console.error('Get departments error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const updateDepartment = async (req, res) => {
    try {
        const affectedRows = await Department.update(req.params.id, req.user.tenant_id, req.body);
        if (affectedRows === 0) {
            return sendError(res, 'Department not found or no changes made', 404);
        }
        return sendSuccess(res, {}, 'Department updated successfully');
    } catch (error) {
        console.error('Update department error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const deleteDepartment = async (req, res) => {
    try {
        const affectedRows = await Department.delete(req.params.id, req.user.tenant_id);
        if (affectedRows === 0) {
            return sendError(res, 'Department not found', 404);
        }
        return sendSuccess(res, {}, 'Department deleted successfully');
    } catch (error) {
        console.error('Delete department error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};
