const express = require('express');
const { body, param, query } = require('express-validator');
const {
  createPrediction,
  getStudentPredictions,
  getAllPredictions,
  exportPredictions,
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

const predictionFilterRules = [
  query('risk')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('risk must be High, Medium, or Low'),
  query('riskLevel')
    .optional()
    .isIn(['High', 'Medium', 'Low'])
    .withMessage('riskLevel must be High, Medium, or Low'),
  query('source')
    .optional()
    .isIn(['module1', 'manual'])
    .withMessage('source must be module1 or manual'),
];

globalRouter.get('/', predictionFilterRules, getAllPredictions);
globalRouter.get('/export', predictionFilterRules, exportPredictions);

module.exports = { studentRouter, globalRouter };
