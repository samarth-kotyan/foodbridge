const express = require('express');
const { db, saveDB } = require('../db');
const router = express.Router();

// Get all donations
router.get('/', (req, res) => {
    res.json(db.donations);
});

// Claim a donation
router.post('/claim', (req, res) => {
    const { id } = req.body;
    const donation = db.donations.find(d => d.id === id);
    if (!donation) {
        return res.status(404).json({ error: 'Donation not found.' });
    }
    if (donation.status === 'claimed') {
        return res.status(400).json({ error: 'Already claimed.' });
    }
    donation.status = 'claimed';
    saveDB();
    res.json({ message: 'Claimed successfully', donation });
});

module.exports = router;
