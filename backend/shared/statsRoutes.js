const express = require('express');
const { db } = require('../db');
const router = express.Router();

router.get('/stats', (req, res) => {
    const totalMeals = db.donations.reduce((sum, d) => sum + (d.qty || 0), 0);
    const claimedMeals = db.donations.filter(d => d.status === 'claimed').reduce((sum, d) => sum + (d.qty || 0), 0);
    const activeNGOs = db.alerts.length + 1340; // Base historical NGOs + new registrations
    const activeVolunteers = db.volunteers.length + (db.currentUser.isRegistered ? 1 : 0);
    
    res.json({
        mealsRescued: 48200 + claimedMeals, // Base + new
        ngosActive: activeNGOs,
        citiesLive: 320,
        volunteers: 12000 + activeVolunteers,
        impactCO2: (48200 + claimedMeals) * 0.0005 // Estimating 0.5kg CO2 per meal
    });
});

module.exports = router;
