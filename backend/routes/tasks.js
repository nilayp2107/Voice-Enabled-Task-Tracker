// API routes for GET/POST
// backend/routes/tasks.js
const express = require('express');
const Task = require('../models/Task');

const router = express.Router();

// GET all tasks
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST new task
router.post('/', async (req, res) => {
  const { title, description, status, priority, dueDate } = req.body;

  if (!title) {
    return res.status(400).json({ message: 'Title is required' });
  }

  try {
    const newTask = new Task({ title, description, status, priority, dueDate });
    if (dueDate && dueDate.trim() !== '') {
      newTask.dueDate = new Date(dueDate);
    }
    await newTask.save();
    res.status(201).json(newTask);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// UPDATE a task
router.put('/:id', async (req, res) => {
  try {
    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    // ← FIX: Convert dueDate string to Date if present
    if (updatedTask.dueDate === '') {
      updatedTask.dueDate = null; // clear date if empty
    } else if (updatedTask.dueDate) {
      updatedTask.dueDate = new Date(updatedTask.dueDate);
    }
    if (!updatedTask) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.json(updatedTask);
  } catch (err) {
    console.error('Update error:', err);
    res.status(400).json({ message: err.message });
  }
});

// DELETE a task
router.delete('/:id', async (req, res) => {
    try{
        const deletedTask = await Task.findByIdAndDelete(req.params.id);

        if(!deletedTask){
            return res.status(404).json({message: 'Task not found '});
        }
        res.json({message: 'Task deleted successfully'});
    }
    catch (err){
        console.error('Delete error: ', err);
        res.status(500).json({message: 'Server error'});
    }
});

// Handle Drag and Drop
router.patch('/:id', async (req, res) => {
  try {
    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;