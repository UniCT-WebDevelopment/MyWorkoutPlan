const express = require('express');
const router = express.Router();
const Gym = require('../models/Gym');
const { isAuthenticated } = require('../middleware/auth');

// Get gyms
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const gyms = await Gym.find()
            .select('name location rating openingHours amenities');

        res.status(200).json(gyms);
    } catch (error) {
        console.error('Error fetching gyms:', error);
        res.status(500).json({ error: 'Error fetching gyms' });
    }
});

// Get gym by ID
router.get('/:id', isAuthenticated, async (req, res) => {
    try {
        const gym = await Gym.findById(req.params.id);

        if (!gym) {
            return res.status(404).json({ error: 'Gym not found' });
        }

        res.status(200).json(gym);
    } catch (error) {
        console.error('Error fetching gym:', error);
        res.status(500).json({ error: 'Error fetching gym' });
    }
});

module.exports = router;
