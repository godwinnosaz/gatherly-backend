import db from '../config/db.js';

export const ImportLog = {
    create: async (data) => {
        const { tenant_id, filename, total_records } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO import_logs (tenant_id, filename, total_records)
                VALUES (?, ?, ?)
            `, [tenant_id, filename, total_records || 0]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    updateProgress: async (id, data) => {
        const { success_count, failed_count, duplicate_count, status } = data;
        try {
            const [result] = await db.query(`
                UPDATE import_logs 
                SET success_count = ?, failed_count = ?, duplicate_count = ?, status = ?
                WHERE id = ?
            `, [success_count, failed_count, duplicate_count, status, id]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    logError: async (logId, rowNumber, rowData, errorMessage) => {
        try {
            const [result] = await db.query(`
                INSERT INTO import_errors (import_log_id, row_number, row_data, error_message)
                VALUES (?, ?, ?, ?)
            `, [logId, rowNumber, JSON.stringify(rowData), errorMessage]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    getHistory: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT * FROM import_logs WHERE tenant_id = ? ORDER BY created_at DESC
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};

export const Migration = {
    checkDuplicate: async (tenantId, email, phone) => {
        if (!email && !phone) return null;
        
        let query = 'SELECT id FROM members WHERE tenant_id = ? AND (';
        const params = [tenantId];
        
        if (email && phone) {
            query += 'email = ? OR phone = ?';
            params.push(email, phone);
        } else if (email) {
            query += 'email = ?';
            params.push(email);
        } else {
            query += 'phone = ?';
            params.push(phone);
        }
        
        query += ')';
        try {
            const [rows] = await db.query(query, params);
            return rows[0];
        } catch (error) {
            throw error;
        }
    }
};
