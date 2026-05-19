const express = require('express');
const { db, saveDB } = require('../db');
const router = express.Router();

// Reward logic constants
const BASE_FARE = 20;
const PER_KM_RATE = 5;

function calcReward(dist) {
    let r = BASE_FARE + (dist * PER_KM_RATE);
    if (dist > 5) r += 15;
    return Math.floor(r);
}

function calcPoints(type) {
    return type === 'Delivery' ? 50 : 20;
}

// Register Volunteer
router.post('/register', (req, res) => {
    const { name, phone, email, city } = req.body;
    if (!name || !phone || !email || !city) {
        return res.status(400).json({ error: 'All fields are required' });
    }
    db.currentUser.id = 'VB-' + Math.floor(1000 + Math.random() * 9000);
    db.currentUser.name = name;
    db.currentUser.isRegistered = true;
    saveDB();
    res.json({ message: 'Registered successfully', user: db.currentUser });
});

// Get current volunteer state
router.get('/', (req, res) => {
    res.json(db.currentUser);
});

// Withdraw wallet
router.post('/withdraw', (req, res) => {
    if (db.currentUser.wallet <= 0) {
        return res.status(400).json({ error: 'Insufficient balance.' });
    }
    const amount = db.currentUser.wallet;
    db.currentUser.wallet = 0;
    saveDB();
    res.json({ message: `Successfully withdrew ₹${amount}.`, volunteer: db.currentUser });
});

// Get leaderboard
router.get('/leaderboard', (req, res) => {
    const allUsers = [...db.volunteers];
    if (db.currentUser.isRegistered) {
        allUsers.push({ id: db.currentUser.id, name: db.currentUser.name, points: db.currentUser.points, deliveries: db.currentUser.deliveries });
    }
    const sorted = allUsers.sort((a, b) => b.points - a.points);
    res.json(sorted);
});

// Export calcReward and calcPoints to be used by taskRoutes
module.exports = { volunteerRouter: router, calcReward, calcPoints };
