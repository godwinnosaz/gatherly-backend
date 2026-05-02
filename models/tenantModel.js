import db from '../config/db.js';

export const Tenant = {
    create: async (data) => {
        const { name, slug } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO tenants (name, slug, onboarding_step, onboarding_completed, status)
                VALUES (?, ?, 1, 0, 'trial')
            `, [name, slug]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findById: async (id) => {
        try {
            const [rows] = await db.query('SELECT * FROM tenants WHERE id = ?', [id]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    findBySlug: async (slug) => {
        try {
            const [rows] = await db.query('SELECT * FROM tenants WHERE slug = ?', [slug]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    updateOwner: async (tenantId, ownerId) => {
        try {
            const [result] = await db.query('UPDATE tenants SET owner_id = ? WHERE id = ?', [ownerId, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }
};
