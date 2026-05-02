import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const getBranding = async (req, res) => {
    const { slug } = req.query;
    try {
        let tenant;
        if (slug === 'demo') {
            const [rows] = await db.query('SELECT * FROM tenants LIMIT 1');
            tenant = rows[0];
        } else {
            const [rows] = await db.query('SELECT * FROM tenants WHERE slug = ?', [slug]);
            tenant = rows[0];
        }

        if (!tenant) {
            return sendError(res, 'Tenant not found', 404);
        }

        const [brandingRows] = await db.query('SELECT * FROM branding WHERE tenant_id = ?', [tenant.id]);
        const branding = brandingRows[0] || {
            primary_color: '#0F172A',
            secondary_color: '#EAB308',
            logo_url: null
        };

        return sendSuccess(res, { tenant, branding });
    } catch (error) {
        console.error('Get branding error:', error);
        return sendError(res, 'Internal server error', 500);
    }
};
