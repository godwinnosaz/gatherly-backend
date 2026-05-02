import db from '../config/db.js';

export const User = {
    // Multi-tenant email search
    findByEmail: async (email, tenantId) => {
        try {
            if (tenantId) {
                const [rows] = await db.query('SELECT * FROM users WHERE email = ? AND tenant_id = ?', [email, tenantId]);
                return rows[0];
            }
            const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    findById: async (id) => {
        try {
            const [rows] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    create: async (userData) => {
        const { tenant_id, email, password, role, name, status } = userData;
        try {
            const [result] = await db.query(
                'INSERT INTO users (tenant_id, email, password, role, name, status) VALUES (?, ?, ?, ?, ?, ?)',
                [tenant_id, email, password, role || 'member', name, status || 'pending']
            );
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    updateLastLogin: async (id) => {
        try {
            await db.query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [id]);
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId) => {
        try {
            const [rows] = await db.query(
                'SELECT id, email, role, name, status, last_login, created_at FROM users WHERE tenant_id = ?',
                [tenantId]
            );
            return rows;
        } catch (error) {
            throw error;
        }
    }
};


