const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const { isAuthenticated } = require('../middleware/auth');

// Get all conversations for current user
router.get('/conversations', isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.userId;

        // Get all messages where user is sender or receiver
        const messages = await Message.find({
            $or: [{ sender: userId }, { receiver: userId }]
        })
            .populate('sender', 'name profilePicture')
            .populate('receiver', 'name profilePicture')
            .sort({ createdAt: -1 });

        // Group by conversation partner
        const conversationsMap = {};
        messages.forEach(msg => {
            const partnerId = msg.sender._id.toString() === userId ?
                msg.receiver._id.toString() : msg.sender._id.toString();

            if (!conversationsMap[partnerId]) {
                conversationsMap[partnerId] = {
                    partner: msg.sender._id.toString() === userId ? msg.receiver : msg.sender,
                    lastMessage: msg,
                    unreadCount: 0
                };
            }

            // Count unread messages
            if (!msg.read && msg.receiver._id.toString() === userId) {
                conversationsMap[partnerId].unreadCount++;
            }
        });

        const conversations = Object.values(conversationsMap);
        res.status(200).json(conversations);
    } catch (error) {
        console.error('Error fetching conversations:', error);
        res.status(500).json({ error: 'Error fetching conversations' });
    }
});

// Get conversation with specific user
router.get('/:userId', isAuthenticated, async (req, res) => {
    try {
        const currentUserId = req.session.userId;
        const otherUserId = req.params.userId;

        const messages = await Message.find({
            $or: [
                { sender: currentUserId, receiver: otherUserId },
                { sender: otherUserId, receiver: currentUserId }
            ]
        })
            .populate('sender', 'name profilePicture')
            .populate('receiver', 'name profilePicture')
            .sort({ createdAt: 1 });

        // Mark messages as read
        await Message.updateMany(
            { sender: otherUserId, receiver: currentUserId, read: false },
            { read: true }
        );

        res.status(200).json(messages);
    } catch (error) {
        console.error('Error fetching conversation:', error);
        res.status(500).json({ error: 'Error fetching conversation' });
    }
});

// Send message
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { receiverId, content } = req.body;

        if (!content || !receiverId) {
            return res.status(400).json({ error: 'Receiver and content required' });
        }

        // Get sender and receiver info
        const User = require('../models/User');
        const Subscription = require('../models/Subscription');

        const [sender, receiver] = await Promise.all([
            User.findById(req.session.userId).select('role'),
            User.findById(receiverId).select('role')
        ]);

        if (!sender || !receiver) {
            return res.status(404).json({ error: 'User not found' });
        }

        let temporaryContactExpiry = null;

        // If client is messaging a coach, set/reset 5-minute temporary window
        if (sender.role === 'user' && receiver.role === 'coach') {
            // Check if there's an active subscription
            const hasSubscription = await Subscription.findOne({
                user: sender._id,
                coach: receiver._id,
                status: 'active'
            });

            // Only set expiry if no active subscription
            // This creates a 5-minute window that resets with each message
            if (!hasSubscription) {
                temporaryContactExpiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes
            }
        }

        const message = new Message({
            sender: req.session.userId,
            receiver: receiverId,
            content,
            temporaryContactExpiry
        });

        await message.save();
        await message.populate('sender', 'name profilePicture');
        await message.populate('receiver', 'name profilePicture');

        // Create notification for receiver
        try {
            await Notification.create({
                userId: message.receiver._id,
                type: 'message',
                title: 'Nuovo Messaggio',
                message: `${message.sender.name} ti ha inviato un messaggio`,
                data: {
                    messageId: message._id,
                    senderId: message.sender._id,
                    senderName: message.sender.name
                }
            });
        } catch (notifError) {
            console.error('Error creating message notification:', notifError);
            // Don't fail the request if notification fails
        }

        // Emit via Socket.IO if available
        if (req.app.get('io')) {
            req.app.get('io').to(receiverId).emit('new-message', message);
        }

        res.status(201).json(message);
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Error sending message' });
    }
});

// Mark message as read
router.put('/:id/read', isAuthenticated, async (req, res) => {
    try {
        const message = await Message.findByIdAndUpdate(
            req.params.id,
            { read: true },
            { new: true }
        );

        res.status(200).json(message);
    } catch (error) {
        console.error('Error marking as read:', error);
        res.status(500).json({ error: 'Error marking message as read' });
    }
});

module.exports = router;
