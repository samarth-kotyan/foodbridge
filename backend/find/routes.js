const express = require('express');
const { db, saveDB } = require('../db');
const router = express.Router();

// Register for alerts (used in the Find section)
router.post('/alerts/register', (req, res) => {
    const { name, phone, email, type } = req.body;
    if (!name || !phone) {
        return res.status(400).json({ error: 'Name and phone are required for alerts.' });
    }
    
    const newAlert = {
        id: 'ALT-' + Math.floor(1000 + Math.random() * 9000),
        name, phone, email, type,
        registeredAt: new Date().toISOString()
    };
    
    if (!db.alerts) db.alerts = [];
    db.alerts.push(newAlert);
    saveDB();
    
    res.json({ message: 'Alert registered successfully', alert: newAlert });
});

module.exports = router;
