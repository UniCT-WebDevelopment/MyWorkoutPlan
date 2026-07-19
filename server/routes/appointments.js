const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { isAuthenticated } = require('../middleware/auth');

// Get appointments
router.get('/', isAuthenticated, async (req, res) => {
    try {
        const userId = req.session.userId;

        const appointments = await Appointment.find({
            $or: [{ client: userId }, { coach: userId }]
        })
            .populate('client', 'name profilePicture')
            .populate('coach', 'name profilePicture')
            .sort({ date: 1 });

        res.status(200).json(appointments);
    } catch (error) {
        console.error('Error fetching appointments:', error);
        res.status(500).json({ error: 'Error fetching appointments' });
    }
});

// Create appointment
router.post('/', isAuthenticated, async (req, res) => {
    try {
        const { coachId, clientId, date, location, notes, status } = req.body;

        // Determine coach and client based on who is creating
        const userId = req.session.userId;
        const finalCoachId = coachId || userId;  // If coachId provided, use it, otherwise creator is coach
        const finalClientId = clientId || userId;  // If clientId provided, use it

        const appointment = new Appointment({
            coach: finalCoachId,
            client: finalClientId,
            date,
            location,
            notes: notes || '',
            status: status || 'confirmed'
        });

        await appointment.save();
        await appointment.populate('coach', 'name profilePicture');
        await appointment.populate('client', 'name profilePicture');

        // Create notification for client if coach is creating the appointment
        if (finalCoachId !== finalClientId) {
            try {
                const coach = await User.findById(finalCoachId);
                const locationName = location?.name || location?.address || 'Posizione specificata';
                const appointmentDate = new Date(date);

                await Notification.create({
                    userId: finalClientId,
                    type: 'appointment',
                    title: 'Nuovo Appuntamento',
                    message: `Il coach ${coach.name} ha programmato un appuntamento per il ${appointmentDate.toLocaleDateString('it-IT')} alle ${appointmentDate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`,
                    data: {
                        appointmentId: appointment._id,
                        coachName: coach.name,
                        coachId: coach._id,
                        date: date,
                        location: locationName
                    }
                });
            } catch (notifError) {
                console.error('Error creating appointment notification:', notifError);
                // Don't fail the request if notification fails
            }
        }

        res.status(201).json(appointment);
    } catch (error) {
        console.error('Error creating appointment:', error);
        res.status(500).json({ error: 'Error creating appointment' });
    }
});

// Update appointment status
router.patch('/:id/status', isAuthenticated, async (req, res) => {
    try {
        const { status } = req.body;

        const appointment = await Appointment.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true, runValidators: true }
        )
            .populate('client', 'name profilePicture')
            .populate('coach', 'name profilePicture');

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        res.status(200).json(appointment);
    } catch (error) {
        console.error('Error updating appointment:', error);
        res.status(500).json({ error: 'Error updating appointment' });
    }
});

// Delete appointment
router.delete('/:id', isAuthenticated, async (req, res) => {
    try {
        const appointment = await Appointment.findById(req.params.id);

        if (!appointment) {
            return res.status(404).json({ error: 'Appointment not found' });
        }

        // Check authorization (only coach or client can delete)
        if (appointment.coach.toString() !== req.session.userId && appointment.client.toString() !== req.session.userId) {
            return res.status(403).json({ error: 'Not authorized to delete this appointment' });
        }

        await Appointment.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: 'Appointment deleted successfully' });
    } catch (error) {
        console.error('Error deleting appointment:', error);
        res.status(500).json({ error: 'Error deleting appointment' });
    }
});

module.exports = router;
