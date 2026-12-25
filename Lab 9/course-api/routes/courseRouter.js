const express = require('express');
const mongoose = require('mongoose');
const Courses = require('../models/Course');

const router = express.Router();

// Router-level middleware: log course API requests
router.use((req, res, next) => {
  console.log(`[Courses Router] ${req.method} ${req.originalUrl}`);
  next();
});

// Middleware to validate MongoDB ObjectId params
function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid course ID format' });
  }
  next();
}

// CREATE - POST /api/courses
router.post('/', async (req, res, next) => {
  try {
    const { title, description, instructor, price, category, enrolledStudents } = req.body;

    const courseData = {
      title,
      description,
      instructor,
      price,
      category,
    };

    if (enrolledStudents !== undefined) {
      courseData.enrolledStudents = enrolledStudents;
    }

    const newCourse = await Courses.create(courseData);
    res.status(201).json({
      message: 'Course created successfully',
      course: newCourse,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: 'Validation failed', errors });
    }
    next(error);
  }
});

// Escape special regex characters in query filters
function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// READ ALL (with optional category/instructor filter) - GET /api/courses
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.category) {
      filter.category = { $regex: `^${escapeRegex(req.query.category)}$`, $options: 'i' };
    }
    if (req.query.instructor) {
      filter.instructor = { $regex: escapeRegex(req.query.instructor), $options: 'i' };
    }

    const courses = await Courses.find(filter).sort({ createdAt: -1 });
    res.json({
      count: courses.length,
      courses,
    });
  } catch (error) {
    next(error);
  }
});

// READ ONE - GET /api/courses/:id
router.get('/:id', validateObjectId, async (req, res, next) => {
  try {
    const course = await Courses.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.json({ course });
  } catch (error) {
    next(error);
  }
});

// UPDATE - PUT /api/courses/:id
router.put('/:id', validateObjectId, async (req, res, next) => {
  try {
    const allowedFields = [
      'title',
      'description',
      'instructor',
      'price',
      'category',
      'enrolledStudents',
    ];
    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided for update' });
    }

    const updatedCourse = await Courses.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({
      message: 'Course updated successfully',
      course: updatedCourse,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err) => err.message);
      return res.status(400).json({ message: 'Validation failed', errors });
    }
    next(error);
  }
});

// ENROLL A STUDENT - PATCH /api/courses/:id/enroll
router.patch('/:id/enroll', validateObjectId, async (req, res, next) => {
  try {
    const updatedCourse = await Courses.findByIdAndUpdate(
      req.params.id,
      { $inc: { enrolledStudents: 1 } },
      { new: true }
    );

    if (!updatedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({
      message: 'Student enrolled successfully',
      course: updatedCourse,
    });
  } catch (error) {
    next(error);
  }
});

// DELETE - DELETE /api/courses/:id
router.delete('/:id', validateObjectId, async (req, res, next) => {
  try {
    const deletedCourse = await Courses.findByIdAndDelete(req.params.id);
    if (!deletedCourse) {
      return res.status(404).json({ message: 'Course not found' });
    }

    res.json({
      message: 'Course deleted successfully',
      course: deletedCourse,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
