const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const Package = require('../models/Package');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { isAuthenticated, isCoach } = require('../middleware/auth');

// Get user's active subscriptions
router.get('/my', isAuthenticated, async (req, res) => {
    try {
        const subscriptions = await Subscription.find({
            user: req.session.userId,
            status: 'active',
            endDate: { $gt: new Date() }
        })
            .populate('coach', 'name profilePicture')
            .populate('package')
            .sort({ createdAt: -1 });

        res.status(200).json(subscriptions);
    } catch (error) {
        console.error('Error fetching subscriptions:', error);
        res.status(500).json({ error: 'Error fetching subscriptions' });
    }
});

// Subscribe to a package
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { packageId } = req.body;

        const package = await Package.findById(packageId).populate('coach');
        if (!package || !package.active) {
            return res.status(404).json({ error: 'Package not found' });
        }

        // Check if user already has active subscription with this coach
        const existingSubscription = await Subscription.findOne({
            user: req.session.userId,
            coach: package.coach._id,
            status: 'active',
            endDate: { $gt: new Date() }
        });

        if (existingSubscription) {
            return res.status(400).json({
                error: 'You already have an active subscription with this coach'
            });
        }

        // Calculate end date
        const startDate = new Date();
        const endDate = new Date(startDate);
        endDate.setDate(endDate.getDate() + package.duration);

        const subscription = new Subscription({
            user: req.session.userId,
            coach: package.coach._id,
            package: packageId,
            startDate,
            endDate
        });

        await subscription.save();
        await subscription.populate('coach', 'name profilePicture');
        await subscription.populate('package');

        // Create notification for coach
        try {
            const client = await User.findById(req.session.userId);

            await Notification.create({
                userId: subscription.coach._id,
                type: 'subscription',
                title: 'Nuovo Abbonamento',
                message: `${client.name} si è abbonato al pacchetto "${subscription.package.name}"`,
                data: {
                    subscriptionId: subscription._id,
                    packageName: subscription.package.name,
                    clientName: client.name,
                    clientId: client._id
                }
            });
        } catch (notifError) {
            console.error('Error creating subscription notification:', notifError);
            // Don't fail the request if notification fails
        }

        res.status(201).json(subscription);
    } catch (error) {
        console.error('Error creating subscription:', error);
        res.status(500).json({ error: 'Error creating subscription' });
    }
});

// Check if user has subscription with specific coach
router.get('/check/:coachId', isAuthenticated, async (req, res) => {
    try {
        const subscription = await Subscription.findOne({
            user: req.session.userId,
            coach: req.params.coachId,
            status: 'active',
            endDate: { $gt: new Date() }
        }).populate('package');

        if (!subscription) {
            return res.status(200).json({ hasSubscription: false });
        }

        res.status(200).json({
            hasSubscription: true,
            subscription
        });
    } catch (error) {
        console.error('Error checking subscription:', error);
        res.status(500).json({ error: 'Error checking subscription' });
    }
});

// Cancel subscription (both user and coach can cancel)
router.delete('/:id', isAuthenticated, async (req, res) => {
    try {
        const subscription = await Subscription.findById(req.params.id);

        if (!subscription) {
            return res.status(404).json({ error: 'Subscription not found' });
        }

        // Check if requester is either the user or the coach
        const isUser = subscription.user.toString() === req.session.userId;
        const isCoach = subscription.coach.toString() === req.session.userId;

        if (!isUser && !isCoach) {
            return res.status(403).json({ error: 'Not authorized to cancel this subscription' });
        }

        subscription.status = 'cancelled';
        await subscription.save();

        res.status(200).json({ message: 'Subscription cancelled successfully' });
    } catch (error) {
        console.error('Error cancelling subscription:', error);
        res.status(500).json({ error: 'Error cancelling subscription' });
    }
});

// Get coach's subscribers (for coach dashboard)
router.get('/coach/subscribers', isAuthenticated, isCoach, async (req, res) => {
    try {
        const subscriptions = await Subscription.find({
            coach: req.session.userId,
            status: 'active',
            endDate: { $gt: new Date() }
        })
            .populate('user', 'name email profilePicture')
            .populate('package')
            .sort({ createdAt: -1 });

        res.status(200).json(subscriptions);
    } catch (error) {
        console.error('Error fetching subscribers:', error);
        res.status(500).json({ error: 'Error fetching subscribers' });
    }
});

module.exports = router;
