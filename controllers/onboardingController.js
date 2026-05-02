import { Onboarding } from '../models/onboardingModel.js';
import { Department } from '../models/coreModels.js';
import { Member } from '../models/memberModel.js';
import { Invitation } from '../models/inviteModel.js';
import { Event } from '../models/eventModel.js';
import { sendInvitationEmail } from '../services/emailService.js';
import crypto from 'crypto';
import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const getOnboardingStatus = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const status = await Onboarding.getStatus(tenantId);
        return sendSuccess(res, status);
    } catch (error) {
        console.error('Get onboarding status error:', error);
        return sendError(res, 'Error fetching onboarding status', 500);
    }
};

export const updateOrgSetup = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const { step, ...data } = req.body;
        await Onboarding.updateStep(tenantId, step, data);
        
        if (data.branding) {
            await Onboarding.setupBranding(tenantId, data.branding);
        }
        
        return sendSuccess(res, {}, 'Organization setup updated successfully');
    } catch (error) {
        console.error('Update org setup error:', error);
        return sendError(res, 'Error updating organization setup', 500);
    }
};

export const setupDepartments = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const { departments, step } = req.body;
        
        for (const dept of departments) {
            await Department.create({
                tenant_id: tenantId,
                name: dept.name,
                description: dept.description,
                leader_id: dept.leader_id
            });
        }
        
        await Onboarding.updateStep(tenantId, step, {});
        return sendSuccess(res, {}, 'Departments setup successfully');
    } catch (error) {
        console.error('Setup departments error:', {
            error: error.message,
            stack: error.stack,
            body: req.body,
            user: req.user
        });
        return sendError(res, `Error setting up departments: ${error.message}`, 500);
    }
};

export const setupEvents = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const { events, step } = req.body;
        
        for (const event of events) {
            // Ensure date format is YYYY-MM-DD HH:MM:SS for MySQL
            const today = new Date().toISOString().split('T')[0];
            let timeStr = event.time || '09:00:00';
            
            // Basic AM/PM to 24h conversion if needed
            if (timeStr.includes('AM') || timeStr.includes('PM')) {
                const [time, modifier] = timeStr.split(' ');
                let [hours, minutes] = time.split(':');
                if (hours === '12') hours = '00';
                if (modifier === 'PM') hours = parseInt(hours, 10) + 12;
                timeStr = `${hours}:${minutes}:00`;
            } else if (timeStr.split(':').length === 2) {
                timeStr = `${timeStr}:00`;
            }

            await Event.create({
                tenant_id: tenantId,
                title: event.title,
                type: event.type,
                event_date: `${today} ${timeStr}`,
                location: event.location || 'Main Auditorium'
            });
        }
        
        await Onboarding.updateStep(tenantId, step, {});
        return sendSuccess(res, {}, 'Events setup successfully');
    } catch (error) {
        console.error('Setup events error:', error);
        return sendError(res, `Error setting up events: ${error.message}`, 500);
    }
};

export const inviteLeaders = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const { invites } = req.body;
        
        // Get organization name for the email
        const [tenantRows] = await db.query('SELECT name FROM tenants WHERE id = ?', [tenantId]);
        const tenant = tenantRows[0];
        
        for (const invite of invites) {
            const token = crypto.randomBytes(32).toString('hex');
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiration

            await Invitation.create({
                tenant_id: tenantId,
                email: invite.email,
                role: invite.role,
                token,
                expires_at: expiresAt.toISOString().slice(0, 19).replace('T', ' ') // Format for MySQL DATETIME
            });

            const inviteLink = `${process.env.FRONTEND_URL}/accept-invite?token=${token}`;
            try {
                await sendInvitationEmail(invite.email, tenant.name, inviteLink);
            } catch (emailError) {
                console.error(`Failed to send email to ${invite.email}:`, emailError.message);
            }
        }
        
        await Onboarding.updateStep(tenantId, 3, {});
        return sendSuccess(res, {}, 'Invitations sent successfully');
    } catch (error) {
        console.error('Error inviting leaders:', error);
        return sendError(res, 'Error inviting leaders', 500);
    }
};

export const importMembers = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        const { members, step } = req.body;
        
        if (members && members.length > 0) {
            for (const member of members) {
                await Member.create({
                    tenant_id: tenantId,
                    first_name: member.first_name,
                    last_name: member.last_name,
                    email: member.email,
                    phone: member.phone,
                    gender: member.gender,
                    status: 'active'
                });
            }
        }
        
        await Onboarding.updateStep(tenantId, step, {});
        return sendSuccess(res, { count: members ? members.length : 0 }, 'Members imported successfully');
    } catch (error) {
        console.error('Import members onboarding error:', error);
        return sendError(res, 'Error importing members', 500);
    }
};

export const completeOnboarding = async (req, res) => {
    try {
        const tenantId = req.user.tenant_id;
        await Onboarding.completeOnboarding(tenantId);
        return sendSuccess(res, {}, 'Onboarding completed');
    } catch (error) {
        console.error('Complete onboarding error:', error);
        return sendError(res, `Error completing onboarding: ${error.message}`, 500);
    }
};
