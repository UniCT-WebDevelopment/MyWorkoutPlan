const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
    coach: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: [true, 'Package name is required'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Package description is required']
    },
    price: {
        type: Number,
        required: [true, 'Package price is required'],
        min: 0
    },
    duration: {
        type: Number, // days
        required: [true, 'Package duration is required'],
        min: 1
    },
    services: {
        chat: {
            type: Boolean,
            default: false
        },
        appointments: {
            type: Boolean,
            default: false
        },
        workoutPlans: {
            type: Boolean,
            default: false
        }
    },
    active: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index for efficient queries
packageSchema.index({ coach: 1, active: 1 });

module.exports = mongoose.model('Package', packageSchema);
