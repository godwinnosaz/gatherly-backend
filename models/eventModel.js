import db from '../config/db.js';

export const Event = {
    create: async (data) => {
        const { tenant_id, title, description, event_date, end_date, location, type, max_attendees } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO events (tenant_id, title, description, event_date, end_date, location, type, max_attendees)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `, [tenant_id, title, description, event_date, end_date, location, type, max_attendees]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    findAll: async (tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT *, 
                (SELECT count(*) FROM event_registrations WHERE event_id = events.id) as rsvp_count,
                (SELECT count(*) FROM attendance WHERE event_id = events.id) as attendance_count
                FROM events 
                WHERE tenant_id = ? 
                ORDER BY event_date DESC
            `, [tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    },

    findById: async (id, tenantId) => {
        try {
            const [rows] = await db.query('SELECT * FROM events WHERE id = ? AND tenant_id = ?', [id, tenantId]);
            return rows[0];
        } catch (error) {
            throw error;
        }
    },

    updateStatus: async (id, tenantId, status) => {
        try {
            const [result] = await db.query('UPDATE events SET status = ? WHERE id = ? AND tenant_id = ?', [status, id, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    },

    update: async (id, tenantId, data) => {
        const { title, description, event_date, end_date, location, type, max_attendees, status } = data;
        try {
            const [result] = await db.query(`
                UPDATE events 
                SET title = ?, description = ?, event_date = ?, end_date = ?, location = ?, type = ?, max_attendees = ?, status = ?
                WHERE id = ? AND tenant_id = ?
            `, [title, description, event_date, end_date, location, type, max_attendees, status, id, tenantId]);
            return result.affectedRows;
        } catch (error) {
            throw error;
        }
    }
};

export const EventRegistration = {
    rsvp: async (data) => {
        const { tenant_id, event_id, member_id } = data;
        try {
            const [result] = await db.query(`
                INSERT INTO event_registrations (tenant_id, event_id, member_id, status)
                VALUES (?, ?, ?, 'rsvp')
                ON DUPLICATE KEY UPDATE status = 'rsvp'
            `, [tenant_id, event_id, member_id]);
            return result.insertId;
        } catch (error) {
            throw error;
        }
    },

    checkIn: async (eventId, memberId, tenantId) => {
        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();

            // Update registration status
            await connection.query(`
                UPDATE event_registrations 
                SET status = 'checked_in', checked_in_at = CURRENT_TIMESTAMP
                WHERE event_id = ? AND member_id = ? AND tenant_id = ?
            `, [eventId, memberId, tenantId]);

            // Add to general attendance table if not already there
            await connection.query(`
                INSERT INTO attendance (tenant_id, event_id, member_id, status)
                VALUES (?, ?, ?, 'present')
            `, [tenantId, eventId, memberId]);

            await connection.commit();
            return true;
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    },

    getAttendees: async (eventId, tenantId) => {
        try {
            const [rows] = await db.query(`
                SELECT r.*, m.first_name, m.last_name, m.phone, m.email
                FROM event_registrations r
                JOIN members m ON r.member_id = m.id
                WHERE r.event_id = ? AND r.tenant_id = ?
            `, [eventId, tenantId]);
            return rows;
        } catch (error) {
            throw error;
        }
    }
};
