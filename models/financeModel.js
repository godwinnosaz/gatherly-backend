import db from '../config/db.js';

export const FundCategory = {
    create: async (data) => {
        const { tenant_id, name, type, description } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO fund_categories (tenant_id, name, type, description)
                VALUES (?, ?, ?, ?)
            `, [tenant_id, name, type, description]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId) => {
        try {
            const [rows] = await db.query('SELECT * FROM fund_categories WHERE tenant_id = ?', [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};

export const Transaction = {
    create: async (data, userId) => {
        const { 
            tenant_id, category_id, member_id, type, 
            amount, payment_method, description, 
            reference_number, transaction_date 
        } = data;

        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            const [result] = await connection.query(`
                INSERT INTO finances (
                    tenant_id, category_id, member_id, type, 
                    amount, payment_method, description, 
                    reference_number, transaction_date
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, [
                tenant_id, category_id, member_id, type, 
                amount, payment_method, description, 
                reference_number, transaction_date
            ]);

            const txId = result.insertId;

            await connection.query(`
                INSERT INTO finance_audit_logs (tenant_id, user_id, action, transaction_id, details)
                VALUES (?, ?, ?, ?, ?)
            `, [tenant_id, userId, 'create', txId, JSON.stringify(data)]);

            await connection.commit();
            return txId;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    findAll: async (tenantId, filters = {}) => {
        let query = `
            SELECT f.*, c.name as category_name, CONCAT(m.first_name, ' ', m.last_name) as member_name
            FROM finances f
            LEFT JOIN fund_categories c ON f.category_id = c.id
            LEFT JOIN members m ON f.member_id = m.id
            WHERE f.tenant_id = ?
        `;
        const params = [tenantId];

        try {
            if (filters.type) {
                query += ' AND f.type = ?';
                params.push(filters.type);
            }

            if (filters.startDate && filters.endDate) {
                query += ' AND f.transaction_date BETWEEN ? AND ?';
                params.push(filters.startDate, filters.endDate);
            }

            query += ' ORDER BY f.transaction_date DESC LIMIT 100';
            const [rows] = await db.query(query, params);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    getSummary: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as total_income,
                    SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expense
                FROM finances
                WHERE tenant_id = ? AND transaction_date >= DATE_FORMAT(NOW(), '%Y-%m-01')
            `, [tenantId]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    }
};
