const express = require('express');
const { body, param } = require('express-validator');
const {
  createPrediction,
  getStudentPredictions,
  getAllPredictions,
} = require('../controllers/predictionController');
const { protect } = require('../middleware/auth');

// ── Student-scoped router ────────────────────────────────────────────────────
// Mounted at: /api/students/:studentId
// mergeParams: true ensures req.params.studentId is accessible
const studentRouter = express.Router({ mergeParams: true });
studentRouter.use(protect);

const studentIdParamRule = [
  param('studentId').isMongoId().withMessage('Invalid student ID format'),
];

studentRouter.post(
  '/predict',
  [
    ...studentIdParamRule,
    body('predictedScore')
      .optional()
      .isFloat({ min: 0, max: 100 })
      .withMessage('predictedScore must be a number between 0 and 100'),
  ],
  createPrediction
);

studentRouter.get('/predictions', studentIdParamRule, getStudentPredictions);

// ── Global predictions router ────────────────────────────────────────────────
// Mounted at: /api/predictions
// Supports ?risk=High|Medium|Low query param
const globalRouter = express.Router();
globalRouter.use(protect);
globalRouter.get('/', getAllPredictions);

module.exports = { studentRouter, globalRouter };
