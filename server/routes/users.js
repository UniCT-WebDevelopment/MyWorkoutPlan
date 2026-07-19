const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const Message = require('../models/Message');
const { isAuthenticated } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Get all users (non-coaches) - for coach to select clients
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const users = await User.find({ role: 'user' })
            .select('name email profilePicture')
            .sort({ name: 1 });

        res.status(200).json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Error fetching users' });
    }
});

// Get coaches (with optional search)
router.get('/coaches', isAuthenticated, async (req, res) => {
    try {
        const { search } = req.query;

        const query = { role: 'coach' };
        if (search) {
            query.name = { $regex: search, $options: 'i' };
        }

        const coaches = await User.find(query)
            .select('name description profilePicture rating totalReviews specializations socialLinks isPremium')
            .sort({ rating: -1 })
            .limit(50);

        res.status(200).json(coaches);
    } catch (error) {
        console.error('Error fetching coaches:', error);
        res.status(500).json({ error: 'Error fetching coaches' });
    }
});

// Get chat clients (for coaches) - active subscribers OR temporary contacts
router.get('/chat-clients', isAuthenticated, async (req, res) => {
    try {
        const coachId = req.session.userId;

        // 1. Get clients from active subscriptions (permanent visibility)
        const subscriptions = await Subscription.find({
            coach: coachId,
            status: 'active'
        }).populate('user', 'name email profilePicture role');

        const subscribedClients = subscriptions.map(sub => sub.user).filter(u => u);

        // 2. Get clients from temporary contacts (5-minute window)
        // Find messages sent BY clients TO this coach with non-expired temporary contact
        const now = new Date();
        const tempContactMessages = await Message.find({
            receiver: coachId,
            temporaryContactExpiry: { $gt: now }  // Not expired
        }).populate('sender', 'name email profilePicture role');

        const tempClients = tempContactMessages
            .map(msg => msg.sender)
            .filter(u => u && u.role === 'user');

        // 3. Merge and deduplicate
        const allClients = [...subscribedClients, ...tempClients];
        const uniqueClients = [...new Map(allClients.map(c => [c._id.toString(), c])).values()];

        res.status(200).json(uniqueClients);
    } catch (error) {
        console.error('Error fetching chat clients:', error);
        res.status(500).json({ error: 'Error fetching chat clients' });
    }
});

// Get chat coaches (for clients) - active subscribers OR temporary contacts
router.get('/chat-coaches', isAuthenticated, async (req, res) => {
    try {
        const currentUserId = req.session.userId;

        // 1. Get coaches from active subscriptions (permanent visibility)
        const subscriptions = await Subscription.find({
            user: currentUserId,
            status: 'active'
        }).populate('coach', 'name email profilePicture role');

        const subscribedCoaches = subscriptions.map(sub => sub.coach).filter(c => c);

        // 2. Get coaches from temporary contacts (5-minute window)
        // Find messages sent BY this client TO coaches with non-expired temporary contact
        const now = new Date();
        const tempContactMessages = await Message.find({
            sender: currentUserId,
            temporaryContactExpiry: { $gt: now }  // Not expired
        }).populate('receiver', 'name email profilePicture role');

        const tempCoaches = tempContactMessages
            .map(msg => msg.receiver)
            .filter(u => u && u.role === 'coach');

        // 3. Merge and deduplicate
        const allCoaches = [...subscribedCoaches, ...tempCoaches];
        const uniqueCoaches = [...new Map(allCoaches.map(c => [c._id.toString(), c])).values()];

        res.status(200).json(uniqueCoaches);
    } catch (error) {
        console.error('Error fetching chat coaches:', error);
        res.status(500).json({ error: 'Error fetching chat coaches' });
    }
});

// Get user by ID
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .select('-password');

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.status(200).json(user);
    } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).json({ error: 'Error fetching user' });
    }
});

// Update user profile
router.put('/profile', isAuthenticated, upload.single('profilePicture'), async (req, res) => {
    try {
        const { name, email, description, specializations, socialLinks } = req.body;

        // Get current user to check role
        const currentUser = await User.findById(req.session.userId).select('role');
        if (!currentUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        const updateData = {};
        if (name) updateData.name = name;
        if (email) updateData.email = email;
        if (description) updateData.description = description;

        if (req.file) {
            updateData.profilePicture = `/uploads/${req.file.filename}`;
        }

        // Coach-specific fields
        if (currentUser.role === 'coach') {
            if (specializations) {
                updateData.specializations = JSON.parse(specializations);
            }
            if (socialLinks) {
                const parsedSocialLinks = JSON.parse(socialLinks);
                console.log('🔍 SERVER DEBUG - Social Links ricevuti:', parsedSocialLinks);
                updateData.socialLinks = parsedSocialLinks;
                console.log('🔍 SERVER DEBUG - updateData.socialLinks:', updateData.socialLinks);
            }
        }

        const user = await User.findByIdAndUpdate(
            req.session.userId,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        console.log('🔍 SERVER DEBUG - User salvato, socialLinks:', user.socialLinks);

        res.status(200).json(user);
    } catch (error) {
        console.error('Error updating profile:', error);
        res.status(500).json({ error: 'Error updating profile' });
    }
});

// Follow/Unfollow user
router.post('/:id/follow', isAuthenticated, async (req, res) => {
    try {
        const targetUserId = req.params.id;
        const currentUserId = req.session.userId;

        if (targetUserId === currentUserId) {
            return res.status(400).json({ error: 'Cannot follow yourself' });
        }

        const currentUser = await User.findById(currentUserId);
        const targetUser = await User.findById(targetUserId);

        if (!targetUser) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Check if already following
        const isFollowing = currentUser.following.includes(targetUserId);

        if (isFollowing) {
            // Unfollow
            currentUser.following = currentUser.following.filter(id => id.toString() !== targetUserId);
            targetUser.followers = targetUser.followers.filter(id => id.toString() !== currentUserId);
        } else {
            // Follow
            currentUser.following.push(targetUserId);
            targetUser.followers.push(currentUserId);
        }

        await currentUser.save();
        await targetUser.save();

        res.status(200).json({
            following: !isFollowing,
            followersCount: targetUser.followers.length,
            followingCount: currentUser.following.length
        });
    } catch (error) {
        console.error('Error toggling follow:', error);
        res.status(500).json({ error: 'Error following/unfollowing user' });
    }
});

// Get user's followers
router.get('/:id/followers', isAuthenticated, async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .populate('followers', 'name email profilePicture role');

        res.status(200).json(user.followers);
    } catch (error) {
        console.error('Error fetching followers:', error);
        res.status(500).json({ error: 'Error fetching followers' });
    }
});

// Get user's following
router.get('/:id/following', isAuthenticated, async (req, res) => {
    try {
        const user = await User.findById(req.params.id)
            .populate('following', 'name email profilePicture role');

        res.status(200).json(user.following);
    } catch (error) {
        console.error('Error fetching following:', error);
        res.status(500).json({ error: 'Error fetching following' });
    }
});

module.exports = router;
