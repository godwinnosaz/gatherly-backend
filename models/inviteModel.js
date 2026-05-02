import db from '../config/db.js';

export const Invitation = {
    create: async (data) => {
        const { tenant_id, email, role, token, expires_at } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO invitations (tenant_id, email, role, token, expires_at)
                VALUES (?, ?, ?, ?, ?)
            `, [tenant_id, email, role, token, expires_at]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findByToken: async (token) => {
        try {
            const [rows] = await db.query(`
                SELECT i.*, t.name as organization_name 
                FROM invitations i
                JOIN tenants t ON i.tenant_id = t.id
                WHERE i.token = ? AND i.status = 'pending' AND i.expires_at > CURRENT_TIMESTAMP
            `, [token]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    markAccepted: async (token) => {
        try {
            const [result] = await db.query(`
                UPDATE invitations SET status = 'accepted' WHERE token = ?
            `, [token]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    getPendingByTenant: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT * FROM invitations WHERE tenant_id = ? AND status = 'pending'
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};
