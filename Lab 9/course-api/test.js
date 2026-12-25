const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { startServer } = require('./server');

const sampleCourses = [
  {
    title: 'Full-Stack Web Development Bootcamp',
    description: 'Learn HTML, CSS, JavaScript, Node.js, Express, and MongoDB from scratch.',
    instructor: 'Angela Yu',
    price: 49.99,
    category: 'Web Development',
  },
  {
    title: 'UI/UX Design Essentials with Figma',
    description: 'Master wireframing, prototyping, and responsive interface design.',
    instructor: 'Daniel Scott',
    price: 39.99,
    category: 'Design',
    enrolledStudents: 120,
  },
  {
    title: 'Digital Marketing Masterclass',
    description: 'SEO, social media advertising, content strategy, and analytics.',
    instructor: 'Phil Ebiner',
    price: 29.99,
    category: 'Marketing',
  },
];

async function request(baseUrl, path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await res.json();
  return { status: res.status, body };
}

async function runTests() {
  let mongoServer;
  let server;

  try {
    console.log('--- Starting in-memory MongoDB for endpoint tests ---');
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();

    server = await startServer(0, uri);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    console.log('\n1. Testing GET / (API info)');
    const rootRes = await request(baseUrl, '/');
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.body.message, 'Course Management API is running');
    console.log('   PASS:', rootRes.status, rootRes.body.message);

    console.log('\n2. Testing POST /api/courses (Create sample courses)');
    const createdCourses = [];
    for (const course of sampleCourses) {
      const res = await request(baseUrl, '/api/courses', {
        method: 'POST',
        body: JSON.stringify(course),
      });
      assert.equal(res.status, 201);
      assert.equal(res.body.course.title, course.title);
      const expectedEnrolled = course.enrolledStudents ?? 0;
      assert.equal(res.body.course.enrolledStudents, expectedEnrolled);
      createdCourses.push(res.body.course);
      console.log(
        `   PASS: Created "${res.body.course.title}" (id=${res.body.course._id}, enrolledStudents=${res.body.course.enrolledStudents})`
      );
    }

    console.log('\n3. Testing POST /api/courses (Validation error on missing fields)');
    const invalidCreate = await request(baseUrl, '/api/courses', {
      method: 'POST',
      body: JSON.stringify({ title: 'Incomplete Course' }),
    });
    assert.equal(invalidCreate.status, 400);
    assert.ok(Array.isArray(invalidCreate.body.errors) && invalidCreate.body.errors.length > 0);
    console.log('   PASS:', invalidCreate.status, invalidCreate.body.errors.join(', '));

    console.log('\n4. Testing GET /api/courses (Read all courses)');
    const allRes = await request(baseUrl, '/api/courses');
    assert.equal(allRes.status, 200);
    assert.equal(allRes.body.count, 3);
    assert.equal(allRes.body.courses.length, 3);
    console.log(`   PASS: Returned ${allRes.body.count} courses`);

    console.log('\n5. Testing GET /api/courses?category=Web%20Development (Filter by category)');
    const filteredRes = await request(baseUrl, '/api/courses?category=Web%20Development');
    assert.equal(filteredRes.status, 200);
    assert.equal(filteredRes.body.count, 1);
    assert.equal(filteredRes.body.courses[0].category, 'Web Development');
    console.log(`   PASS: Returned ${filteredRes.body.count} course (${filteredRes.body.courses[0].title})`);

    const targetId = createdCourses[0]._id;

    console.log('\n6. Testing GET /api/courses/:id (Read single course)');
    const singleRes = await request(baseUrl, `/api/courses/${targetId}`);
    assert.equal(singleRes.status, 200);
    assert.equal(singleRes.body.course._id, targetId);
    console.log(`   PASS: Retrieved "${singleRes.body.course.title}"`);

    console.log('\n7. Testing GET /api/courses/invalid-id (Invalid ObjectId)');
    const badIdRes = await request(baseUrl, '/api/courses/invalid-id');
    assert.equal(badIdRes.status, 400);
    console.log('   PASS:', badIdRes.status, badIdRes.body.message);

    console.log('\n8. Testing PUT /api/courses/:id (Update course)');
    const updateRes = await request(baseUrl, `/api/courses/${targetId}`, {
      method: 'PUT',
      body: JSON.stringify({
        price: 59.99,
        description: 'Updated bootcamp covering Node.js, Express 5, and Mongoose.',
      }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.course.price, 59.99);
    assert.match(updateRes.body.course.description, /Express 5/);
    console.log(`   PASS: Updated price to $${updateRes.body.course.price}`);

    console.log('\n9. Testing PATCH /api/courses/:id/enroll (Increment enrolled students)');
    const enrollRes = await request(baseUrl, `/api/courses/${targetId}/enroll`, {
      method: 'PATCH',
    });
    assert.equal(enrollRes.status, 200);
    assert.equal(enrollRes.body.course.enrolledStudents, 1);
    console.log(`   PASS: enrolledStudents is now ${enrollRes.body.course.enrolledStudents}`);

    console.log('\n10. Testing DELETE /api/courses/:id (Delete course)');
    const deleteRes = await request(baseUrl, `/api/courses/${targetId}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 200);
    assert.equal(deleteRes.body.course._id, targetId);

    const afterDeleteRes = await request(baseUrl, `/api/courses/${targetId}`);
    assert.equal(afterDeleteRes.status, 404);
    console.log('   PASS: Deleted course and verified GET returns 404');

    console.log('\n11. Testing unknown route (404 handler)');
    const notFoundRes = await request(baseUrl, '/api/unknown');
    assert.equal(notFoundRes.status, 404);
    console.log('   PASS:', notFoundRes.status, notFoundRes.body.message);

    console.log('\nAll 11 endpoint tests passed successfully!');
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongoServer) {
      await mongoServer.stop();
    }
  }
}

runTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});

