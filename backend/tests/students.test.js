const request = require('supertest');
const { connectTestDB, disconnectTestDB } = require('./setup');
const app = require('../server');
const User = require('../src/models/User');
const Student = require('../src/models/Student');

describe('Students API (/api/students)', () => {
  const ts = Date.now();
  const teacherEmail = `jest_stu_teacher_${ts}@performiq.test`;
  const testStudentId = `JEST_STU_${ts}`;
  let teacherToken = '';
  let teacherId = '';

  beforeAll(async () => {
    await connectTestDB();

    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Jest Student Owner',
        email: teacherEmail,
        password: 'TestPassword123!',
      });

    teacherToken = regRes.body.data.token;
    teacherId = regRes.body.data.user._id;
  });

  afterAll(async () => {
    await Student.deleteMany({ studentId: testStudentId });
    await User.deleteMany({ email: teacherEmail });
    await disconnectTestDB();
  });

  test('POST /api/students creates a student scoped to the authenticated teacher', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        studentId: testStudentId,
        name: 'Jest Sample Student',
        age: 19,
        gender: 'Female',
        attendance_percentage: 85,
        study_hours_per_day: 3.5,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.student.studentId).toBe(testStudentId);
    expect(res.body.data.student.assignedTeacher).toBe(teacherId);
  });

  test('POST /api/students returns 400 on validation failure', async () => {
    const res = await request(app)
      .post('/api/students')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({
        studentId: `JEST_BAD_${ts}`,
        // missing required "name" and invalid age (> 25)
        age: 99,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeTruthy();
  });

  test('POST /api/students returns 401 when no JWT token is provided', async () => {
    const res = await request(app)
      .post('/api/students')
      .send({
        studentId: `JEST_UNAUTH_${ts}`,
        name: 'Unauthorized Student',
      });

    expect(res.statusCode).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Not authenticated');
  });
});
