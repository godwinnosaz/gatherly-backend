import { Event, EventRegistration } from '../models/eventModel.js';
import { sendSuccess, sendError } from '../utils/responseHelper.js';

export const createEvent = async (req, res) => {
    try {
        const id = await Event.create({ ...req.body, tenant_id: req.user.tenant_id });
        return sendSuccess(res, { id }, 'Event created successfully', 201);
    } catch (error) {
        console.error('Create event error:', error);
        return sendError(res, 'Failed to create event', 500);
    }
};

export const updateEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const tenant_id = req.user.tenant_id;
        
        const affectedRows = await Event.update(id, tenant_id, req.body);
        
        if (affectedRows === 0) {
            return sendError(res, 'Event not found or unauthorized', 404);
        }
        
        return sendSuccess(res, null, 'Event updated successfully');
    } catch (error) {
        console.error('Update event error:', error);
        return sendError(res, 'Failed to update event', 500);
    }
};

export const getEvents = async (req, res) => {
    try {
        const events = await Event.findAll(req.user.tenant_id);
        return sendSuccess(res, events);
    } catch (error) {
        console.error('Get events error:', error);
        return sendError(res, 'Failed to fetch events', 500);
    }
};

export const rsvpEvent = async (req, res) => {
    const { eventId, memberId } = req.body;
    try {
        await EventRegistration.rsvp({ 
            tenant_id: req.user.tenant_id, 
            event_id: eventId, 
            member_id: memberId 
        });
        return sendSuccess(res, {}, 'RSVP confirmed');
    } catch (error) {
        console.error('RSVP event error:', error);
        return sendError(res, 'Failed to RSVP', 500);
    }
};

export const checkInMember = async (req, res) => {
    const { eventId, memberId } = req.body;
    try {
        await EventRegistration.checkIn(eventId, memberId, req.user.tenant_id);
        return sendSuccess(res, {}, 'Check-in successful');
    } catch (error) {
        console.error('Check-in error:', error);
        return sendError(res, 'Failed to check-in', 500);
    }
};

export const getEventDetails = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id, req.user.tenant_id);
        
        if (!event) {
            return sendError(res, 'Event not found', 404);
        }

        const attendees = await EventRegistration.getAttendees(req.params.id, req.user.tenant_id);
        return sendSuccess(res, { event, attendees });
    } catch (error) {
        console.error('Get event details error:', error);
        return sendError(res, 'Failed to fetch event details', 500);
    }
};
