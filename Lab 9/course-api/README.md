# Course Management API (CSE343 Lab 9)

Udemy-style Course Management backend built with **Express.js**, **MongoDB**, **Mongoose**, and **Express Router**.

## Project Structure

```text
course-api/
├── server.js
├── routes/
│   └── courseRouter.js
├── models/
│   └── Course.js
├── test.js
├── .env.example
└── package.json
```

## Course Schema (`Courses`)

| Field              | Type   | Required | Default / Constraints     |
| ------------------ | ------ | -------- | ------------------------- |
| `title`            | String | Yes      | Trimmed                   |
| `description`      | String | Yes      | Trimmed                   |
| `instructor`       | String | Yes      | Trimmed                   |
| `price`            | Number | Yes      | `>= 0`                    |
| `category`         | String | Yes      | Trimmed                   |
| `enrolledStudents` | Number | No       | `0`, `>= 0`               |

## Setup & Running

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example` and set your MongoDB connection string (`MONGODB_URI`, either MongoDB Atlas or local MongoDB):
   ```bash
   cp .env.example .env
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Run the automated end-to-end test suite (uses an isolated in-memory MongoDB instance):
   ```bash
   npm test
   ```

## API Endpoints

| Method   | Endpoint                     | Description                                          |
| -------- | ---------------------------- | ---------------------------------------------------- |
| `GET`    | `/`                          | API status and endpoint list                         |
| `POST`   | `/api/courses`               | Create a new course                                  |
| `GET`    | `/api/courses`               | Get all courses (`?category=` and `?instructor=`)    |
| `GET`    | `/api/courses/:id`           | Get a single course by ID                            |
| `PUT`    | `/api/courses/:id`           | Update a course by ID                                |
| `PATCH`  | `/api/courses/:id/enroll`    | Enroll a student (increments `enrolledStudents` +1)  |
| `DELETE` | `/api/courses/:id`           | Delete a course by ID                                |

## Sample Requests (`curl`)

### Create a course
```bash
curl -X POST http://localhost:5000/api/courses \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Full-Stack Web Development Bootcamp",
    "description": "Learn HTML, CSS, JavaScript, Node.js, Express, and MongoDB.",
    "instructor": "Angela Yu",
    "price": 49.99,
    "category": "Web Development"
  }'
```

### Get all courses (or filter by category)
```bash
curl http://localhost:5000/api/courses
curl "http://localhost:5000/api/courses?category=Web%20Development"
```

### Update a course
```bash
curl -X PUT http://localhost:5000/api/courses/<COURSE_ID> \
  -H "Content-Type: application/json" \
  -d '{"price": 59.99}'
```

### Enroll a student
```bash
curl -X PATCH http://localhost:5000/api/courses/<COURSE_ID>/enroll
```

### Delete a course
```bash
curl -X DELETE http://localhost:5000/api/courses/<COURSE_ID>
```

