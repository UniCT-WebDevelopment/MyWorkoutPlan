const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const { isAuthenticated } = require('../middleware/auth');

// Create review
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { coachId, rating, comment } = req.body;

        const review = new Review({
            coach: coachId,
            user: req.session.userId,
            rating,
            comment
        });

        await review.save();
        await review.populate('user', 'name profilePicture');

        res.status(201).json(review);
    } catch (error) {
        console.error('Error creating review:', error);
        res.status(500).json({ error: 'Error creating review' });
    }
});

// Get reviews for a specific coach
router.get('/coach/:coachId', isAuthenticated, async (req, res) => {
    try {
        const reviews = await Review.find({ coach: req.params.coachId })
            .populate('user', 'name profilePicture')
            .sort({ createdAt: -1 });

        res.status(200).json(reviews);
    } catch (error) {
        console.error('Error fetching reviews:', error);
        res.status(500).json({ error: 'Error fetching reviews' });
    }
});

// Get rating history for trend chart
router.get('/coach/:coachId/history', isAuthenticated, async (req, res) => {
    try {
        const reviews = await Review.find({ coach: req.params.coachId })
            .select('rating createdAt')
            .sort({ createdAt: 1 });

        // Group by month and calculate averages
        const monthlyData = {};
        reviews.forEach(review => {
            const date = new Date(review.createdAt);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (!monthlyData[monthKey]) {
                monthlyData[monthKey] = { total: 0, count: 0 };
            }

            monthlyData[monthKey].total += review.rating;
            monthlyData[monthKey].count += 1;
        });

        // Convert to array format for Chart.js
        const history = Object.keys(monthlyData).map(monthKey => ({
            month: monthKey,
            averageRating: monthlyData[monthKey].total / monthlyData[monthKey].count
        }));

        res.status(200).json(history);
    } catch (error) {
        console.error('Error fetching rating history:', error);
        res.status(500).json({ error: 'Error fetching rating history' });
    }
});

module.exports = router;
