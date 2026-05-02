import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/userModel.js';
import { Invitation } from '../models/inviteModel.js';
import { Member } from '../models/memberModel.js';
import { Tenant } from '../models/tenantModel.js';
import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

const JWT_SECRET = process.env.JWT_SECRET || 'gatherly_secret_key';

export const verifyInvite = async (req, res) => {
    const { token } = req.params;
    try {
        const invite = await Invitation.findByToken(token);
        if (!invite) {
            return sendError(res, 'Invalid or expired invitation', 404);
        }
        return sendSuccess(res, invite);
    } catch (error) {
        console.error('Verify invite error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const acceptInvite = async (req, res) => {
    const { token, name, password } = req.body;
    try {
        const invite = await Invitation.findByToken(token);
        if (!invite) {
            return sendError(res, 'Invalid or expired invitation', 404);
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // Create User
            const [userResult] = await connection.query(
                'INSERT INTO users (tenant_id, email, password, role, name, status) VALUES (?, ?, ?, ?, ?, ?)',
                [invite.tenant_id, invite.email, hashedPassword, invite.role, name, 'active']
            );
            const userId = userResult.insertId;

            // Also create a Member record for the leader
            await connection.query(
                'INSERT INTO members (tenant_id, user_id, first_name, last_name, email, status) VALUES (?, ?, ?, ?, ?, ?)',
                [invite.tenant_id, userId, name.split(' ')[0], name.split(' ').slice(1).join(' ') || '', invite.email, 'active']
            );

            // Mark Invitation as Accepted
            await connection.query('UPDATE invitations SET status = "accepted" WHERE token = ?', [token]);

            await connection.commit();
            return sendSuccess(res, {}, 'Account created successfully. You can now log in.');
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Accept invite error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const register = async (req, res) => {
    const { email, password, name, role } = req.body;

    try {
        if (!email || !password || !name) {
            return sendError(res, 'All fields are required', 400);
        }

        const existingUser = await User.findByEmail(email);
        if (existingUser) {
            return sendError(res, 'User already exists', 400);
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            let tenantId;
            if (role === 'super_admin' || !role) {
                const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
                const [tenantResult] = await connection.query(
                    'INSERT INTO tenants (name, slug, status, onboarding_step) VALUES (?, ?, ?, ?)',
                    [`${name}'s Fellowship`, `${slug}-${Date.now().toString().slice(-4)}`, 'trial', 1]
                );
                tenantId = tenantResult.insertId;
            } else {
                return sendError(res, 'Direct registration is only available for new organizations.', 400);
            }

            // Create user
            const [userResult] = await connection.query(
                'INSERT INTO users (tenant_id, email, password, role, name, status) VALUES (?, ?, ?, ?, ?, ?)',
                [tenantId, email, hashedPassword, role || 'super_admin', name, 'active']
            );
            const userId = userResult.insertId;

            // Update tenant owner
            await connection.query('UPDATE tenants SET owner_id = ? WHERE id = ?', [userId, tenantId]);

            await connection.commit();
            return sendSuccess(res, { userId, tenantId }, 'User registered successfully', 201);
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    } catch (error) {
        console.error('Registration error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return sendError(res, 'Email and password are required', 400);
        }

        const user = await User.findByEmail(email);
        if (!user) {
            return sendError(res, 'Invalid credentials', 401);
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return sendError(res, 'Invalid credentials', 401);
        }

        await User.updateLastLogin(user.id);

        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role, 
                name: user.name,
                tenant_id: user.tenant_id 
            },
            JWT_SECRET,
            { expiresIn: '30d' }
        );

        const [tenantRows] = await db.query('SELECT onboarding_completed FROM tenants WHERE id = ?', [user.tenant_id]);
        const tenant = tenantRows[0];

        return sendSuccess(res, {
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                name: user.name,
                tenant_id: user.tenant_id,
                onboarding_completed: tenant?.onboarding_completed || 0
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) {
            return sendError(res, 'User not found', 404);
        }
        
        const [tenantRows] = await db.query('SELECT onboarding_completed FROM tenants WHERE id = ?', [user.tenant_id]);
        const tenant = tenantRows[0];
        
        const { password, ...userData } = user;
        return sendSuccess(res, { ...userData, onboarding_completed: tenant?.onboarding_completed || 0 });
    } catch (error) {
        console.error('GetMe error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};

export const logout = async (req, res) => {
    return sendSuccess(res, {}, 'Logged out successfully');
};
