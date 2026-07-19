const express = require('express');
const router = express.Router();
const Post = require('../models/Post');
const { isAuthenticated } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Get all posts
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const posts = await Post.find()
            .populate('author', 'name profilePicture role')
            .populate('comments.user', 'name profilePicture')
            .sort({ createdAt: -1 })
            .limit(50);

        res.status(200).json(posts);
    } catch (error) {
        console.error('Error fetching posts:', error);
        res.status(500).json({ error: 'Error fetching posts' });
    }
});

// Create post
router.post('/', isAuthenticated, upload.single('image'), async (req, res) => {
    try {
        const { content } = req.body;
        const image = req.file ? `/uploads/${req.file.filename}` : null;

        const post = new Post({
            author: req.session.userId,
            content,
            image
        });

        await post.save();
        await post.populate('author', 'name profilePicture role');

        res.status(201).json(post);
    } catch (error) {
        console.error('Error creating post:', error);
        res.status(500).json({ error: 'Error creating post' });
    }
});

// Like/Unlike post
router.post('/:id/like', isAuthenticated, async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        const userId = req.session.userId;
        const index = post.likes.indexOf(userId);

        if (index === -1) {
            post.likes.push(userId);
        } else {
            post.likes.splice(index, 1);
        }

        await post.save();
        res.status(200).json(post);
    } catch (error) {
        console.error('Error liking post:', error);
        res.status(500).json({ error: 'Error liking post' });
    }
});

// Add comment
router.post('/:id/comment', isAuthenticated, async (req, res) => {
    try {
        const { text } = req.body;

        const post = await Post.findById(req.params.id);
        if (!post) {
            return res.status(404).json({ error: 'Post not found' });
        }

        post.comments.push({
            user: req.session.userId,
            text
        });

        await post.save();
        await post.populate('comments.user', 'name profilePicture');

        res.status(200).json(post);
    } catch (error) {
        console.error('Error commenting:', error);
        res.status(500).json({ error: 'Error adding comment' });
    }
});

module.exports = router;
