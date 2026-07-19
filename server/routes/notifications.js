const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { isAuthenticated } = require('../middleware/auth');

// Get all notifications for current user
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const notifications = await Notification.find({
            userId: req.session.userId
        })
            .sort({ createdAt: -1 })
            .limit(50); // Limit to 50 most recent

        res.status(200).json(notifications);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Error fetching notifications' });
    }
});

// Mark notification as read
router.patch('/:id/read', isAuthenticated, async (req, res) => {
    try {
        const notification = await Notification.findOne({
            _id: req.params.id,
            userId: req.session.userId // Security: ensure user owns this notification
        });

        if (!notification) {
            return res.status(404).json({ error: 'Notification not found' });
        }

        notification.read = true;
        await notification.save();

        res.status(200).json(notification);
    } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ error: 'Error updating notification' });
    }
});

// Mark all notifications as read
router.patch('/mark-all-read', isAuthenticated, async (req, res) => {
    try {
        await Notification.updateMany(
            { userId: req.session.userId, read: false },
            { read: true }
        );

        res.status(200).json({ message: 'All notifications marked as read' });
    } catch (error) {
        console.error('Error marking all as read:', error);
        res.status(500).json({ error: 'Error updating notifications' });
    }
});

// Delete notification
router.delete('/:id', isAuthenticated, async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            userId: req.session.userId // Security: ensure user owns this notification
        });

        if (!notification) {
            return res.status(404).json({ error: 'Notification not found' });
        }

        res.status(200).json({ message: 'Notification deleted successfully' });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ error: 'Error deleting notification' });
    }
});

// Get unread count
router.get('/unread/count', isAuthenticated, async (req, res) => {
    try {
        const count = await Notification.countDocuments({
            userId: req.session.userId,
            read: false
        });

        res.status(200).json({ count });
    } catch (error) {
        console.error('Error counting unread notifications:', error);
        res.status(500).json({ error: 'Error counting notifications' });
    }
});

module.exports = router;
