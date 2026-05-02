import db from '../config/db.js';

export const Onboarding = {
    getStatus: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT onboarding_step, onboarding_completed 
                FROM tenants 
                WHERE id = ?
            `, [tenantId]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    updateStep: async (tenantId, step, data) => {
        const fields = [];
        const params = [];

        try {
            if (data.name) { fields.push('name = ?'); params.push(data.name); }
            if (data.ministry_type) { fields.push('ministry_type = ?'); params.push(data.ministry_type); }
            if (data.denomination) { fields.push('denomination = ?'); params.push(data.denomination); }
            if (data.location) { fields.push('location = ?'); params.push(data.location); }
            if (data.contact_email) { fields.push('contact_email = ?'); params.push(data.contact_email); }
            if (data.contact_phone) { fields.push('contact_phone = ?'); params.push(data.contact_phone); }
            if (data.website) { fields.push('website = ?'); params.push(data.website); }

            // Always update the step
            fields.push('onboarding_step = ?');
            params.push(step);

            params.push(tenantId);

            const sql = `UPDATE tenants SET ${fields.join(', ')} WHERE id = ?`;
            const [result] = await db.query(sql, params);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    completeOnboarding: async (tenantId) => {
        try {
            const [result] = await db.query(`
                UPDATE tenants 
                SET onboarding_completed = 1, status = 'active' 
                WHERE id = ?
            `, [tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    // Specific methods for setup steps if needed
    setupBranding: async (tenantId, brandingData) => {
        const { logo_url, primary_color, secondary_color } = brandingData;
        try {
            const [result] = await db.query(`
                INSERT INTO branding (tenant_id, logo_url, primary_color, secondary_color)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    logo_url = VALUES(logo_url),
                    primary_color = VALUES(primary_color),
                    secondary_color = VALUES(secondary_color)
            `, [tenantId, logo_url, primary_color, secondary_color]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }
};
