import db from '../config/db.js';

export const Intelligence = {
    getMemberRiskAssessment: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                WITH LatestAttendance AS (
                    SELECT member_id, MAX(created_at) as last_seen, count(*) as total_attendance
                    FROM attendance
                    WHERE tenant_id = ?
                    GROUP BY member_id
                )
                SELECT 
                    m.id, m.first_name, m.last_name, m.email, m.phone, m.status,
                    la.last_seen,
                    la.total_attendance,
                    CASE 
                        WHEN la.last_seen < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'High Risk'
                        WHEN la.last_seen < DATE_SUB(NOW(), INTERVAL 14 DAY) THEN 'Medium Risk'
                        ELSE 'Stable'
                    END as risk_level,
                    CASE
                        WHEN la.last_seen IS NULL THEN 'New Member Integration Needed'
                        WHEN la.last_seen < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Urgent Outreach Required'
                        WHEN la.last_seen < DATE_SUB(NOW(), INTERVAL 14 DAY) THEN 'Check-in Recommended'
                        ELSE 'Healthy Engagement'
                    END as recommendation
                FROM members m
                LEFT JOIN LatestAttendance la ON m.id = la.member_id
                WHERE m.tenant_id = ? AND m.status = 'active'
                AND (la.last_seen < DATE_SUB(NOW(), INTERVAL 14 DAY) OR la.last_seen IS NULL)
                ORDER BY la.last_seen ASC
                LIMIT 20
            `, [tenantId, tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    getGrowthPrediction: async (tenantId) => {
        try {
            const [statsRows] = await db.query(`
                SELECT 
                    (SELECT count(*) FROM members WHERE tenant_id = ? AND status = 'active') as active_base,
                    (SELECT count(*) FROM attendance WHERE tenant_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)) as weekly_active,
                    (SELECT count(*) FROM members WHERE tenant_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 30 DAY)) as new_signups
            `, [tenantId, tenantId, tenantId]);
            const stats = statsRows[0];

            const [retentionRiskRows] = await db.query(`
                SELECT count(*) as count
                FROM (
                    SELECT member_id, MAX(created_at) as last_seen
                    FROM attendance
                    WHERE tenant_id = ?
                    GROUP BY member_id
                    HAVING last_seen < DATE_SUB(NOW(), INTERVAL 21 DAY)
                ) as sub
            `, [tenantId]);
            const retentionRiskCount = retentionRiskRows[0].count;

            return {
                ...stats,
                retention_risk_count: retentionRiskCount,
                projected_growth: stats.new_signups > stats.weekly_active * 0.1 ? 'Aggressive' : 'Stable',
                health_indicator: stats.weekly_active > stats.active_base * 0.6 ? 'Healthy' : 'Needs Attention'
            };
        } catch (error) {
            throw error;
        }
    },

    getLeadershipVitality: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    d.name as department_name,
                    CONCAT(m.first_name, ' ', m.last_name) as leader_name,
                    (SELECT count(*) FROM member_departments dm WHERE dm.department_id = d.id) as staff_count,
                    CASE 
                        WHEN (SELECT count(*) FROM member_departments dm WHERE dm.department_id = d.id) > 15 THEN 'High Load'
                        ELSE 'Optimal'
                    END as burnout_risk
                FROM departments d
                JOIN members m ON d.leader_id = m.id
                WHERE d.tenant_id = ?
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    getGrowthTrends: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    DATE_FORMAT(created_at, '%Y-%m') as month,
                    count(*) as count
                FROM members
                WHERE tenant_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 6 MONTH)
                GROUP BY month
                ORDER BY month ASC
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    getAttendanceTrends: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    DATE_FORMAT(DATE_SUB(created_at, INTERVAL WEEKDAY(created_at) DAY), '%Y-%m-%d') as week_start,
                    count(*) as count
                FROM attendance
                WHERE tenant_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 12 WEEK)
                GROUP BY week_start
                ORDER BY week_start ASC
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    getFinancialAnalytics: async (tenantId) => {
        try {
            const [trends] = await db.query(`
                SELECT 
                    DATE_FORMAT(transaction_date, '%Y-%m') as month,
                    SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
                    SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense
                FROM finances
                WHERE tenant_id = ? AND transaction_date > DATE_SUB(NOW(), INTERVAL 6 MONTH)
                GROUP BY month
                ORDER BY month ASC
            `, [tenantId]);

            const [categories] = await db.query(`
                SELECT type, SUM(amount) as total
                FROM finances
                WHERE tenant_id = ? AND transaction_date > DATE_SUB(NOW(), INTERVAL 30 DAY)
                GROUP BY type
            `, [tenantId]);

            return { trends, categories };
        } catch (error) {
            throw error;
        }
    },

    getDepartmentMetrics: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT 
                    d.name,
                    (SELECT count(*) FROM members m WHERE m.tenant_id = d.tenant_id) as total_members,
                    (SELECT count(*) FROM attendance a WHERE a.tenant_id = d.tenant_id AND a.created_at > DATE_SUB(NOW(), INTERVAL 7 DAY)) as recent_attendance
                FROM departments d
                WHERE d.tenant_id = ?
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};
