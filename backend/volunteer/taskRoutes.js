const express = require('express');
const { db, saveDB } = require('../db');
const { calcReward, calcPoints } = require('./routes');
const router = express.Router();

// Get available tasks
router.get('/', (req, res) => {
    const availableTasks = db.tasks.filter(t => t.status === 'Pending');
    // Add dynamic rewards and points to the response
    const tasksWithRewards = availableTasks.map(t => ({
        ...t,
        reward: calcReward(t.distance),
        points: calcPoints(t.type)
    }));
    res.json(tasksWithRewards);
});

// Accept a task
router.post('/accept', (req, res) => {
    const { taskId } = req.body;
    
    if (db.currentUser.activeTask) {
        return res.status(400).json({ error: 'You already have an active task.' });
    }

    const taskIndex = db.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1 || db.tasks[taskIndex].status !== 'Pending') {
        return res.status(404).json({ error: 'Task not found or already accepted.' });
    }

    db.tasks[taskIndex].status = 'Accepted';
    db.currentUser.activeTask = db.tasks[taskIndex];
    saveDB();
    
    res.json({ message: 'Task accepted successfully', task: db.currentUser.activeTask, volunteer: db.currentUser });
});

// Update task status (Picked, Delivered)
router.post('/status', (req, res) => {
    const { status } = req.body;
    
    if (!db.currentUser.activeTask) {
        return res.status(400).json({ error: 'No active task found.' });
    }

    const validStatuses = ['Picked', 'Delivered'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Invalid status update.' });
    }

    db.currentUser.activeTask.status = status;
    
    // Also update the global tasks array
    const taskIndex = db.tasks.findIndex(t => t.id === db.currentUser.activeTask.id);
    if(taskIndex !== -1) {
        db.tasks[taskIndex].status = status;
    }

    // If delivered, update stats and complete task
    if (status === 'Delivered') {
        const reward = calcReward(db.currentUser.activeTask.distance);
        const pts = calcPoints(db.currentUser.activeTask.type);
        
        db.currentUser.wallet += reward;
        db.currentUser.points += pts;
        db.currentUser.deliveries += 1;
        
        const completedTask = {
            ...db.currentUser.activeTask,
            status: 'Delivered',
            completedAt: new Date().toISOString(),
            earnedReward: reward,
            earnedPoints: pts
        };

        if (!db.currentUser.history) db.currentUser.history = [];
        db.currentUser.history.unshift(completedTask);
        
        db.currentUser.activeTask = null; // Clear active task
        
        saveDB();
        return res.json({ 
            message: 'Delivery completed!', 
            task: completedTask, 
            volunteer: db.currentUser,
            earnedReward: reward,
            earnedPoints: pts
        });
    }

    saveDB();
    res.json({ 
        message: `Task marked as ${status}`, 
        task: db.currentUser.activeTask,
        volunteer: db.currentUser 
    });
});

module.exports = router;
