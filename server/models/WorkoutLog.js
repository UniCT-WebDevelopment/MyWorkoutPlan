const mongoose = require('mongoose');

const workoutLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    plan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'WorkoutPlan'
    },
    date: { type: Date, default: Date.now },
    exercises: [{
        name: { type: String, required: true },
        sets: [{
            reps: { type: Number, required: true, min: 0 },
            weight: { type: Number, required: true, min: 0 }
        }]
    }]
}, {
    timestamps: true
});

// Indexes for queries
workoutLogSchema.index({ user: 1, date: -1 });
workoutLogSchema.index({ plan: 1 });

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
