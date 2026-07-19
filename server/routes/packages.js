const express = require('express');
const router = express.Router();
const Package = require('../models/Package');
const { isAuthenticated } = require('../middleware/auth');

// Get packages for a specific coach
router.get('/coach/:coachId', isAuthenticated, async (req, res) => {
    try {
        const packages = await Package.find({
            coach: req.params.coachId,
            active: true
        }).sort({ price: 1 });

        res.status(200).json(packages);
    } catch (error) {
        console.error('Error fetching packages:', error);
        res.status(500).json({ error: 'Error fetching packages' });
    }
});

// Get logged-in coach's own packages
router.get('/my', isAuthenticated, async (req, res) => {
    try {
        const packages = await Package.find({
            coach: req.session.userId,
            active: true
        }).sort({ createdAt: -1 });

        res.status(200).json(packages);
    } catch (error) {
        console.error('Error fetching my packages:', error);
        res.status(500).json({ error: 'Error fetching packages' });
    }
});

// Create new package (coach only)
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { name, description, price, duration, services } = req.body;

        const package = new Package({
            coach: req.session.userId,
            name,
            description,
            price,
            duration,
            services
        });

        await package.save();
        res.status(201).json(package);
    } catch (error) {
        console.error('Error creating package:', error);
        res.status(500).json({ error: 'Error creating package' });
    }
});

// Update package
router.put('/:id', isAuthenticated, async (req, res) => {
    try {
        const package = await Package.findOne({
            _id: req.params.id,
            coach: req.session.userId
        });

        if (!package) {
            return res.status(404).json({ error: 'Package not found' });
        }

        const { name, description, price, duration, services, active } = req.body;

        if (name) package.name = name;
        if (description) package.description = description;
        if (price !== undefined) package.price = price;
        if (duration) package.duration = duration;
        if (services) package.services = services;
        if (active !== undefined) package.active = active;

        await package.save();
        res.status(200).json(package);
    } catch (error) {
        console.error('Error updating package:', error);
        res.status(500).json({ error: 'Error updating package' });
    }
});

// Delete package (soft delete - set active=false)
router.delete('/:id', isAuthenticated, async (req, res) => {
    try {
        const package = await Package.findOne({
            _id: req.params.id,
            coach: req.session.userId
        });

        if (!package) {
            return res.status(404).json({ error: 'Package not found' });
        }

        package.active = false;
        await package.save();

        res.status(200).json({ message: 'Package deleted successfully' });
    } catch (error) {
        console.error('Error deleting package:', error);
        res.status(500).json({ error: 'Error deleting package' });
    }
});

module.exports = router;
