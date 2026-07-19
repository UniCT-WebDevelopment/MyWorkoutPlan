const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    coach: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    package: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Package',
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'expired', 'cancelled'],
        default: 'active'
    },
    startDate: {
        type: Date,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Indexes for efficient queries
subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ coach: 1, status: 1 });
subscriptionSchema.index({ endDate: 1 });

// Method to check if subscription is expired
subscriptionSchema.methods.isExpired = function () {
    return new Date() > this.endDate;
};

// Pre-save hook to update status based on endDate
subscriptionSchema.pre('save', function (next) {
    if (this.isExpired() && this.status === 'active') {
        this.status = 'expired';
    }
    next();
});

module.exports = mongoose.model('Subscription', subscriptionSchema);
