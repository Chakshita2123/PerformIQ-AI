const express = require('express');
const { param, query } = require('express-validator');
const {
  ALLOWED_SORT_FIELDS,
  getStudents,
  createStudent,
  getStudent,
  updateStudent,
  deleteStudent,
  importStudents,
  exportStudents,
} = require('../controllers/studentController');
const { protect, requireRole } = require('../middleware/auth');
const uploadCsv = require('../middleware/uploadCsv');
const { buildStudentValidators } = require('../utils/studentValidator');

const router = express.Router();

// All student routes require a valid JWT
router.use(protect);

// Param and query validators
const idParamRule = [
  param('id').isMongoId().withMessage('Invalid student ID format'),
];

const listQueryRules = [
  query('sortBy')
    .optional()
    .isIn(ALLOWED_SORT_FIELDS)
    .withMessage(`sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}`),
  query('riskLevel')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('riskLevel must be High, Medium, or Low'),
  query('order')
    .optional()
    .isIn(['asc', 'desc', 'ASC', 'DESC'])
    .withMessage('order must be asc or desc'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc', 'ASC', 'DESC'])
    .withMessage('sortOrder must be asc or desc'),
  query('assignedTeacher')
    .optional()
    .isMongoId()
    .withMessage('Invalid assignedTeacher ID format'),
];

// Shared validator sets generated from STUDENT_FIELD_RULES
const createRules = buildStudentValidators(true);
const updateRules = buildStudentValidators(false);

// GET /api/students
router.get('/', listQueryRules, getStudents);

// GET /api/students/export — must be defined BEFORE /:id
router.get('/export', listQueryRules, exportStudents);

// POST /api/students/import — must be defined BEFORE /:id
router.post('/import', uploadCsv.single('file'), importStudents);

// POST /api/students
router.post('/', createRules, createStudent);

// GET /api/students/:id
router.get('/:id', idParamRule, getStudent);

// PUT /api/students/:id — all fields optional for partial updates
router.put('/:id', [...idParamRule, ...updateRules], updateStudent);

// DELETE /api/students/:id — admin only
router.delete('/:id', idParamRule, requireRole('admin'), deleteStudent);

module.exports = router;
