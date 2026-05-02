import jwt from 'jsonwebtoken';
import { sendError } from '../utils/responseHelper.js';

export const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return sendError(res, 'Unauthorized: No token provided', 401);
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'gatherly_secret_key');
        req.user = decoded;
        next();
    } catch (error) {
        return sendError(res, 'Unauthorized: Invalid token', 401);
    }
};

/**
 * Enhanced authorization middleware supporting role hierarchy and platform-wide access.
 * @param {string[]} roles - Allowed roles for this role.
 */
export const authorize = (roles = []) => {
    if (typeof roles === 'string') {
        roles = [roles];
    }

    return (req, res, next) => {
        if (!req.user) {
            return sendError(res, 'Unauthorized', 401);
        }

        // Platform Admin (Gatherly Staff) bypasses all role checks
        if (req.user.role === 'platform_admin') {
            return next();
        }

        const userRole = req.user.role;
        
        if (roles.length && !roles.includes(userRole)) {
            return sendError(res, 'Forbidden: Insufficient permissions for this role', 403);
        }

        next();
    };
};
