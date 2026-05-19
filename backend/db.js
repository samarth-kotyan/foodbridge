const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '..', 'database.json');

const defaultDB = {
    tasks: [
        { id: 'T101', type: 'Delivery', pickup: 'Green Bakery, Andheri', drop: 'Hope Shelter, Bandra', distance: 6.2, time: '25 min', status: 'Pending' },
        { id: 'T102', type: 'Pickup', pickup: 'Fresh Mart, Juhu', drop: 'FoodBridge Hub, Vile Parle', distance: 3.1, time: '15 min', status: 'Pending' },
        { id: 'T103', type: 'Delivery', pickup: 'Taj Hotel, Colaba', drop: 'Street Kids NGO, Fort', distance: 2.5, time: '12 min', status: 'Pending' }
    ],
    volunteers: [
        { id: 'V1', name: 'Ravi Kumar', points: 1240, deliveries: 28 },
        { id: 'V2', name: 'Aisha Patel', points: 950, deliveries: 19 },
        { id: 'V3', name: 'Arjun Singh', points: 540, deliveries: 11 },
        { id: 'V4', name: 'Sneha R.', points: 320, deliveries: 7 }
    ],
    donations: [
        { id: 'FB-1001', name: 'Biryani & Raita', emoji: '🍛', qty: 40, type: 'Non-Veg', source: 'Wedding', city: 'Hyderabad', area: 'Banjara Hills', mins: 45, status: 'available', tags: ['Spicy', 'Rice'], dist: 1.2, postedAt: new Date().toISOString() },
        { id: 'FB-1002', name: 'Wedding Buffet', emoji: '🍽️', qty: 120, type: 'Mixed', source: 'Wedding', city: 'Bangalore', area: 'Koramangala', mins: 90, status: 'available', tags: ['Variety', 'Fresh'], dist: 2.8, postedAt: new Date().toISOString() },
        { id: 'FB-1003', name: 'Dal & Roti', emoji: '🫓', qty: 25, type: 'Veg', source: 'Hostel', city: 'Mumbai', area: 'Andheri', mins: 0, status: 'claimed', tags: ['Vegan', 'Simple'], dist: 1.5, postedAt: new Date().toISOString() }
    ],
    currentUser: {
        id: null,
        name: null,
        wallet: 0,
        points: 0,
        deliveries: 0,
        activeTask: null,
        isRegistered: false
    },
    alerts: []
};

function loadDB() {
    if (fs.existsSync(DB_FILE)) {
        try {
            return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        } catch(e) {
            console.error("Error reading database.json, falling back to defaults.");
        }
    }
    return JSON.parse(JSON.stringify(defaultDB));
}

const db = loadDB();

function saveDB() {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

module.exports = { db, saveDB };
