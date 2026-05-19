const express = require('express');
const { db, saveDB } = require('../db');
const router = express.Router();

// Post new surplus food
router.post('/', (req, res) => {
    const newDonation = req.body;
    newDonation.id = 'FB-' + Math.floor(1000 + Math.random() * 9000);
    newDonation.status = 'available';
    newDonation.postedAt = new Date().toISOString();
    
    // Create a volunteer task for pickup
    const newTask = {
        id: 'T' + Math.floor(1000 + Math.random() * 9000),
        type: 'Pickup',
        pickup: newDonation.address || newDonation.area || 'Unknown',
        drop: 'Nearest FoodBridge Hub',
        distance: newDonation.dist || +(Math.random() * 5 + 0.5).toFixed(1),
        time: '15 min',
        status: 'Pending'
    };
    db.tasks.push(newTask);
    db.donations.unshift(newDonation);
    saveDB();
    res.json({ message: 'Donation created', donation: newDonation });
});

module.exports = router;
