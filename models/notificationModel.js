import db from '../config/db.js';

export const Notification = {
    create: async (data) => {
        const { tenant_id, user_id, title, message, type, priority, link } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO notifications (tenant_id, user_id, title, message, type, priority, link)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `, [tenant_id, user_id, title, message, type || 'info', priority || 'normal', link || null]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (userId, tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT * FROM notifications 
                WHERE user_id = ? AND tenant_id = ? 
                ORDER BY created_at DESC 
                LIMIT 50
            `, [userId, tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    markAsRead: async (id, userId) => {
        try {
            const [result] = await db.query(`
                UPDATE notifications SET is_read = 1 
                WHERE id = ? AND user_id = ?
            `, [id, userId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    markAllAsRead: async (userId, tenantId) => {
        try {
            const [result] = await db.query(`
                UPDATE notifications SET is_read = 1 
                WHERE user_id = ? AND tenant_id = ?
            `, [userId, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    getUnreadCount: async (userId, tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT count(*) as count FROM notifications 
                WHERE user_id = ? AND tenant_id = ? AND is_read = 0
            `, [userId, tenantId]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    }
};

export const Announcement = {
    create: async (data) => {
        const { tenant_id, author_id, title, content, target_audience } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO announcements (tenant_id, author_id, title, content, target_audience)
                VALUES (?, ?, ?, ?, ?)
            `, [tenant_id, author_id, title, content, target_audience || 'all']);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT a.*, u.name as author_name 
                FROM announcements a
                JOIN users u ON a.author_id = u.id
                WHERE a.tenant_id = ? AND a.status = 'published'
                ORDER BY a.created_at DESC
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};
