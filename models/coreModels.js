import db from '../config/db.js';

export const Attendance = {
    record: async (data) => {
        const { tenant_id, event_id, member_id, status, recorded_by } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO attendance (tenant_id, event_id, member_id, status, recorded_by)
                VALUES (?, ?, ?, ?, ?)
            `, [tenant_id, event_id, member_id, status || 'present', recorded_by]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findByEvent: async (eventId, tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT a.*, m.first_name, m.last_name 
                FROM attendance a
                JOIN members m ON a.member_id = m.id
                WHERE a.event_id = ? AND a.tenant_id = ?
            `, [eventId, tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};

export const Department = {
    create: async (data) => {
        const { tenant_id, name, description, leader_id } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO departments (tenant_id, name, description, leader_id)
                VALUES (?, ?, ?, ?)
            `, [tenant_id, name, description || null, leader_id || null]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT d.*, CONCAT(m.first_name, ' ', m.last_name) as leader_name
                FROM departments d
                LEFT JOIN members m ON d.leader_id = m.id
                WHERE d.tenant_id = ?
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    update: async (id, tenantId, data) => {
        const fields = Object.keys(data);
        if (fields.length === 0) return null;
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = [...Object.values(data), id, tenantId];
        try {
            const [result] = await db.query(`UPDATE departments SET ${setClause} WHERE id = ? AND tenant_id = ?`, params);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    delete: async (id, tenantId) => {
        try {
            const [result] = await db.query('DELETE FROM departments WHERE id = ? AND tenant_id = ?', [id, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }
};
