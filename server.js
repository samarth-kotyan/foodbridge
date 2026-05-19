const express = require('express');
const cors = require('cors');
const path = require('path');

// Import modular routes
const donateRoutes = require('./backend/donate/routes');
const feedRoutes = require('./backend/feed/routes');
const findRoutes = require('./backend/find/routes');
const { volunteerRouter } = require('./backend/volunteer/routes');
const taskRoutes = require('./backend/volunteer/taskRoutes');
const uploadRoutes = require('./backend/shared/uploadRoutes');
const statsRoutes = require('./backend/shared/statsRoutes');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
    console.log(`${req.method} ${req.url}`);
    next();
});

app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Mount routes
app.use('/api/donations', donateRoutes);
app.use('/api/donations', feedRoutes);
app.use('/api', findRoutes); // handles /api/alerts/register
app.use('/api/volunteer', volunteerRouter);
app.use('/api', volunteerRouter); // handles /api/leaderboard
app.use('/api/tasks', taskRoutes);
app.use('/api/tasks/upload-proof', uploadRoutes); // handles /api/tasks/upload-proof/proof (if used)
app.use('/api/upload', uploadRoutes);
app.use('/api', statsRoutes);

// Start Server
app.listen(PORT, () => {
    console.log(`FoodBridge Backend API is running on http://localhost:${PORT}`);
    console.log(`- Modular Backend Architecture Initialized -`);
});
