require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const courseRouter = require('./routes/courseRouter');

const app = express();

// Built-in middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Application-level logger middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Root health / info endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Course Management API is running',
    endpoints: {
      createCourse: 'POST /api/courses',
      getAllCourses: 'GET /api/courses',
      filterCourses: 'GET /api/courses?category=Web%20Development',
      getCourseById: 'GET /api/courses/:id',
      updateCourse: 'PUT /api/courses/:id',
      enrollStudent: 'PATCH /api/courses/:id/enroll',
      deleteCourse: 'DELETE /api/courses/:id',
    },
  });
});

// Mount Courses router
app.use('/api/courses', courseRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Global error-handling middleware
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }
  console.error('Server error:', err);
  res.status(500).json({ message: 'Internal server error' });
});

const DEFAULT_URI = 'mongodb://127.0.0.1:27017/coursesdb';

const connectDatabase = async (uri = process.env.MONGODB_URI || DEFAULT_URI) => {
  try {
    await mongoose.connect(uri);
    console.log('Successful Connection to MongoDB');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    throw error;
  }
};

const startServer = async (port = process.env.PORT || 5000, uri) => {
  await connectDatabase(uri);
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      const actualPort = server.address().port;
      console.log(`Server is running on http://localhost:${actualPort}`);
      console.log('Press Ctrl+C to stop the server');
      resolve(server);
    });
  });
};

if (require.main === module) {
  startServer().catch(() => process.exit(1));
}

module.exports = { app, connectDatabase, startServer };

