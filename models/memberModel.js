import db from '../config/db.js';

export const Member = {
    create: async (memberData) => {
        const {
            tenant_id, user_id, first_name, last_name, email, phone, gender, status, spiritual_growth_level
        } = memberData;

        try {
            const [result] = await db.query(`
                INSERT INTO members (
                    tenant_id, user_id, first_name, last_name, email, phone, gender, status, spiritual_growth_level
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                tenant_id, user_id || null, first_name, last_name, email || null, phone || null,
                gender || null, status || 'active', spiritual_growth_level || 'believer'
            ]);

            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId, filters = {}, userContext = null) => {
        let sql = 'SELECT m.* FROM members m';
        const params = [tenantId];
        const conditions = ['m.tenant_id = ?', 'm.status != "archived"'];

        try {
            // RBAC Scoping for Department Leaders
            if (userContext && userContext.role === 'department_leader') {
                sql += ` JOIN member_departments dm ON m.id = dm.member_id 
                         JOIN departments d ON dm.department_id = d.id`;
                conditions.push('d.leader_id = (SELECT id FROM members WHERE user_id = ?)');
                params.push(userContext.id);
            }

            if (filters.status) {
                conditions.push('m.status = ?');
                params.push(filters.status);
            }

            if (filters.search) {
                conditions.push('(m.first_name LIKE ? OR m.last_name LIKE ? OR m.email LIKE ?)');
                const searchPattern = `%${filters.search}%`;
                params.push(searchPattern, searchPattern, searchPattern);
            }

            sql += ' WHERE ' + conditions.join(' AND ');
            
            const [rows] = await db.query(sql, params);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    findById: async (id, tenantId) => {
        try {
            const [rows] = await db.query('SELECT * FROM members WHERE id = ? AND tenant_id = ?', [id, tenantId]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    update: async (id, tenantId, memberData) => {
        const fields = Object.keys(memberData);
        if (fields.length === 0) return null;

        const setClause = fields.map(field => `${field} = ?`).join(', ');
        const params = [...Object.values(memberData), id, tenantId];

        try {
            const [result] = await db.query(`UPDATE members SET ${setClause} WHERE id = ? AND tenant_id = ?`, params);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    delete: async (id, tenantId) => {
        try {
            // Soft delete by archiving
            const [result] = await db.query('UPDATE members SET status = "archived" WHERE id = ? AND tenant_id = ?', [id, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }
};
