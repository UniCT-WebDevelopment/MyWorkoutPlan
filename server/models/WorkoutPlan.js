const mongoose = require('mongoose');

const workoutPlanSchema = new mongoose.Schema({
    coach: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    client: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: [true, 'Plan name is required'],
        trim: true
    },
    description: { type: String },
    exercises: [{
        name: { type: String, required: true },
        sets: { type: Number, required: true, min: 1 },
        reps: { type: String, required: true }, // e.g., "8-12" or "10"
        weight: { type: Number, min: 0 }, // Suggested weight in kg
        restTime: { type: Number, min: 0 }, // Rest time in seconds
        notes: { type: String }
    }],
    assignedDate: { type: Date, default: Date.now },
    active: { type: Boolean, default: true }
}, {
    timestamps: true
});

// Indexes
workoutPlanSchema.index({ client: 1, active: 1 });
workoutPlanSchema.index({ coach: 1 });

module.exports = mongoose.model('WorkoutPlan', workoutPlanSchema);
