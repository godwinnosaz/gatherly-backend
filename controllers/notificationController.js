import { Notification, Announcement } from '../models/notificationModel.js';
import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const getNotifications = async (req, res) => {
    try {
        const [notifications, unreadCount] = await Promise.all([
            Notification.findAll(req.user.id, req.user.tenant_id),
            Notification.getUnreadCount(req.user.id, req.user.tenant_id)
        ]);
        return sendSuccess(res, { notifications, unreadCount: unreadCount.count });
    } catch (error) {
        console.error('Get notifications error:', error);
        return sendError(res, 'Failed to fetch notifications', 500);
    }
};

export const markRead = async (req, res) => {
    try {
        await Notification.markAsRead(req.params.id, req.user.id);
        return sendSuccess(res, {}, 'Notification marked as read');
    } catch (error) {
        console.error('Mark read error:', error);
        return sendError(res, 'Failed to update notification', 500);
    }
};

export const markAllRead = async (req, res) => {
    try {
        await Notification.markAllAsRead(req.user.id, req.user.tenant_id);
        return sendSuccess(res, {}, 'All notifications marked as read');
    } catch (error) {
        console.error('Mark all read error:', error);
        return sendError(res, 'Failed to update notifications', 500);
    }
};

export const getAnnouncements = async (req, res) => {
    try {
        const announcements = await Announcement.findAll(req.user.tenant_id);
        return sendSuccess(res, announcements);
    } catch (error) {
        console.error('Get announcements error:', error);
        return sendError(res, 'Failed to fetch announcements', 500);
    }
};

export const createAnnouncement = async (req, res) => {
    const { title, content, target_audience } = req.body;
    try {
        const announcementId = await Announcement.create({
            tenant_id: req.user.tenant_id,
            author_id: req.user.id,
            title,
            content,
            target_audience
        });

        // Trigger in-app notifications for the audience
        const [users] = await db.query('SELECT id FROM users WHERE tenant_id = ?', [req.user.tenant_id]);
        
        for (const user of users) {
            if (user.id !== req.user.id) { // Don't notify the author
                await Notification.create({
                    tenant_id: req.user.tenant_id,
                    user_id: user.id,
                    title: `New Announcement: ${title}`,
                    message: content.substring(0, 100),
                    type: 'info',
                    priority: 'normal'
                });
            }
        }

        return sendSuccess(res, { announcementId }, 'Announcement published');
    } catch (error) {
        console.error('Create announcement error:', error);
        return sendError(res, 'Failed to publish announcement', 500);
    }
};
