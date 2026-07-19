const mongoose = require('mongoose');

const gymSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Gym name is required'],
        trim: true
    },
    location: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
        address: String
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    openingHours: {
        open: String, // e.g., "06:00"
        close: String // e.g., "22:00"
    },
    amenities: [String], // e.g., ["Pool", "Sauna", "Personal Training"]
    photos: [String],
    description: String
}, {
    timestamps: true
});

// Geospatial index for location-based queries
gymSchema.index({ 'location.lat': 1, 'location.lng': 1 });

module.exports = mongoose.model('Gym', gymSchema);
