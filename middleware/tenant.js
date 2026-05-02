import { sendError } from '../utils/responseHelper.js';

export const tenantIsolation = (req, res, next) => {
    // 1. If user is authenticated, we get tenant_id from their token
    if (req.user && req.user.tenant_id !== undefined) {
        req.tenantId = req.user.tenant_id;
        return next();
    }

    // 2. Alternatively, for public tenant endpoints
    const headerTenantId = req.headers['x-tenant-id'];
    if (headerTenantId) {
        req.tenantId = parseInt(headerTenantId);
        return next();
    }

    // Platform Admins
    if (req.user && req.user.role === 'platform_admin') {
        const impersonateId = req.query.tenantId || req.headers['x-impersonate-tenant-id'];
        if (impersonateId) {
            req.tenantId = parseInt(impersonateId);
        }
        return next();
    }

    next();
};

export const requireTenant = (req, res, next) => {
    if (req.tenantId === undefined || req.tenantId === null) {
        return sendError(res, 'Tenant context is required for this operation', 400);
    }
    next();
};
