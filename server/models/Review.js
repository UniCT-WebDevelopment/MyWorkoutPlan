const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    coach: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    rating: {
        type: Number,
        required: [true, 'Rating is required'],
        min: 1,
        max: 5
    },
    comment: { type: String, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
}, {
    timestamps: true
});

// Index
reviewSchema.index({ coach: 1, createdAt: -1 });

// Update coach rating after saving review
reviewSchema.post('save', async function () {
    const User = mongoose.model('User');
    const Review = mongoose.model('Review');

    const reviews = await Review.find({ coach: this.coach });
    const avgRating = reviews.reduce((acc, rev) => acc + rev.rating, 0) / reviews.length;

    await User.findByIdAndUpdate(this.coach, {
        rating: Math.round(avgRating * 10) / 10,
        totalReviews: reviews.length
    });
});

module.exports = mongoose.model('Review', reviewSchema);
