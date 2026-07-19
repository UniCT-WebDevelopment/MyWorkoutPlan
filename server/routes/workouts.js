const express = require('express');
const router = express.Router();
const WorkoutPlan = require('../models/WorkoutPlan');
const WorkoutLog = require('../models/WorkoutLog');
const Notification = require('../models/Notification');
const { isAuthenticated, isCoach } = require('../middleware/auth');

// Get user's workout plans
router.get('/plans', isAuthenticated, async (req, res) => {
    try {
        const plans = await WorkoutPlan.find({
            client: req.session.userId,
            active: true
        })
            .populate('coach', 'name profilePicture')
            .sort({ assignedDate: -1 });

        res.status(200).json(plans);
    } catch (error) {
        console.error('Error fetching plans:', error);
        res.status(500).json({ error: 'Error fetching workout plans' });
    }
});

// Get all workout plans created by coach (for coach dashboard)
router.get('/coach/me', isAuthenticated, async (req, res) => {
    try {
        const plans = await WorkoutPlan.find({ coach: req.session.userId })
            .populate('client', 'name email profilePicture')
            .sort({ createdAt: -1 });

        res.status(200).json(plans);
    } catch (error) {
        console.error('Error fetching coach plans:', error);
        res.status(500).json({ error: 'Error fetching coach plans' });
    }
});

// Get single workout plan by ID
router.get('/plans/:id', isAuthenticated, async (req, res) => {
    try {
        const plan = await WorkoutPlan.findById(req.params.id)
            .populate('client', 'name email profilePicture');

        if (!plan) {
            return res.status(404).json({ error: 'Workout plan not found' });
        }

        // Check authorization (either coach or client)
        if (plan.coach.toString() !== req.session.userId && plan.client._id.toString() !== req.session.userId) {
            return res.status(403).json({ error: 'Not authorized to view this plan' });
        }

        res.status(200).json(plan);
    } catch (error) {
        console.error('Error fetching workout plan:', error);
        res.status(500).json({ error: 'Error fetching workout plan' });
    }
});

// Create workout plan (Coach only)
router.post('/plans', isAuthenticated, isCoach, async (req, res) => {
    try {
        const { clientId, name, description, exercises } = req.body;

        const plan = new WorkoutPlan({
            coach: req.session.userId,
            client: clientId,
            name,
            description,
            exercises
        });

        await plan.save();
        await plan.populate('client', 'name email');
        await plan.populate('coach', 'name');

        // Create notification for client
        try {
            await Notification.create({
                userId: plan.client._id,
                type: 'workout_plan',
                title: 'Nuova Scheda Allenamento',
                message: `Il coach ${plan.coach.name} ti ha assegnato una nuova scheda: "${plan.name}"`,
                data: {
                    planId: plan._id,
                    planName: plan.name,
                    coachName: plan.coach.name,
                    coachId: plan.coach._id
                }
            });
        } catch (notifError) {
            console.error('Error creating notification:', notifError);
            // Don't fail the request if notification fails
        }

        res.status(201).json(plan);
    } catch (error) {
        console.error('Error creating workout plan:', error);
        res.status(400).json({ error: error.message || 'Error creating workout plan' });
    }
});

// Update workout plan (Coach only)
router.put('/plans/:id', isAuthenticated, isCoach, async (req, res) => {
    try {
        const { name, description, exercises, clientId } = req.body;

        const plan = await WorkoutPlan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({ error: 'Workout plan not found' });
        }

        // Verify coach owns this plan
        if (plan.coach.toString() !== req.session.userId) {
            return res.status(403).json({ error: 'Not authorized to update this plan' });
        }

        // Update plan
        plan.name = name;
        plan.description = description;
        plan.exercises = exercises;
        if (clientId) {
            plan.client = clientId;
        }

        await plan.save();

        res.status(200).json(plan);
    } catch (error) {
        console.error('Error updating workout plan:', error);
        res.status(400).json({ error: error.message || 'Error updating workout plan' });
    }
});

// Log workout
router.post('/logs', isAuthenticated, async (req, res) => {
    try {
        const { planId, exercises } = req.body;

        const log = new WorkoutLog({
            user: req.session.userId,
            plan: planId,
            exercises
        });

        await log.save();

        // Create notification for coach if plan exists
        if (planId) {
            try {
                const plan = await WorkoutPlan.findById(planId)
                    .populate('client', 'name')
                    .populate('coach');

                if (plan && plan.coach) {
                    await Notification.create({
                        userId: plan.coach._id,
                        type: 'workout_completed',
                        title: 'Allenamento Completato',
                        message: `${plan.client.name} ha completato l'allenamento "${plan.name}"`,
                        data: {
                            planId: plan._id,
                            planName: plan.name,
                            clientName: plan.client.name,
                            clientId: plan.client._id,
                            logId: log._id
                        }
                    });
                }
            } catch (notifError) {
                console.error('Error creating workout completion notification:', notifError);
                // Don't fail the request if notification fails
            }
        }

        res.status(201).json(log);
    } catch (error) {
        console.error('Error logging workout:', error);
        res.status(500).json({ error: 'Error logging workout' });
    }
});

// Get workout history
router.get('/logs/history', isAuthenticated, async (req, res) => {
    try {
        const logs = await WorkoutLog.find({ user: req.session.userId })
            .populate('plan', 'name')
            .sort({ date: -1 })
            .limit(100);

        res.status(200).json(logs);
    } catch (error) {
        console.error('Error fetching history:', error);
        res.status(500).json({ error: 'Error fetching workout history' });
    }
});

// Get progress for specific exercise
router.get('/progress/:exerciseName', isAuthenticated, async (req, res) => {
    try {
        const { exerciseName } = req.params;

        const logs = await WorkoutLog.find({
            user: req.session.userId,
            'exercises.name': exerciseName
        }).sort({ date: 1 });

        const progressData = logs.map(log => {
            const exercise = log.exercises.find(e => e.name === exerciseName);
            const maxWeight = Math.max(...exercise.sets.map(s => s.weight));

            return {
                date: log.date,
                weight: maxWeight
            };
        });

        res.status(200).json(progressData);
    } catch (error) {
        console.error('Error fetching progress:', error);
        res.status(500).json({ error: 'Error fetching progress' });
    }
});

// Delete workout plan (Coach only)
router.delete('/plans/:id', isAuthenticated, isCoach, async (req, res) => {
    try {
        const plan = await WorkoutPlan.findById(req.params.id);

        if (!plan) {
            return res.status(404).json({ error: 'Workout plan not found' });
        }

        // Verify coach owns this plan
        if (plan.coach.toString() !== req.session.userId) {
            return res.status(403).json({ error: 'Not authorized to delete this plan' });
        }

        await WorkoutPlan.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: 'Workout plan deleted successfully' });
    } catch (error) {
        console.error('Error deleting workout plan:', error);
        res.status(500).json({ error: 'Error deleting workout plan' });
    }
});

module.exports = router;
