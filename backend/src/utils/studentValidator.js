const { body } = require('express-validator');

/**
 * Shared validation rules for Student fields.
 * Used in two places so create/update routes and CSV row import enforce
 * the exact same constraints:
 *   1. buildStudentValidators(isCreate) -> express-validator chains for routes
 *   2. validateStudentRow(rawRow)       -> synchronous row validator for CSV import
 */
const STUDENT_FIELD_RULES = {
  studentId: {
    type: 'string',
    requiredOnCreate: true,
    requiredMessage: 'studentId is required',
    emptyMessage: 'studentId cannot be empty',
  },
  name: {
    type: 'string',
    requiredOnCreate: true,
    maxLength: 150,
    requiredMessage: 'name is required',
    emptyMessage: 'name cannot be empty',
    message: 'name cannot exceed 150 characters',
  },
  age: { type: 'int', min: 10, max: 25, message: 'age must be 10–25' },
  gender: {
    type: 'enum',
    values: ['Female', 'Male', 'Other'],
    message: 'gender must be Female, Male or Other',
  },
  education_level: {
    type: 'enum',
    values: ['High School', 'Undergraduate'],
    message: 'Invalid education_level',
  },
  school_type: {
    type: 'enum',
    values: ['Public', 'Private', 'Charter'],
    message: 'Invalid school_type',
  },
  family_income: {
    type: 'enum',
    values: ['Low', 'Lower-Middle', 'Middle', 'Upper-Middle', 'High'],
    message: 'Invalid family_income',
  },
  parent_education: {
    type: 'enum',
    values: ['High School', 'Associate', 'Bachelor', 'Master', 'Doctorate'],
    message: 'Invalid parent_education',
  },
  urban_rural: {
    type: 'enum',
    values: ['Rural', 'Suburban', 'Urban'],
    message: 'Invalid urban_rural',
  },
  previous_exam_score: {
    type: 'float',
    min: 0,
    max: 100,
    message: 'previous_exam_score must be 0–100',
  },
  previous_gpa: {
    type: 'float',
    min: 0,
    max: 4.0,
    message: 'previous_gpa must be 0–4.0',
  },
  attendance_percentage: {
    type: 'float',
    min: 0,
    max: 100,
    message: 'attendance_percentage must be 0–100',
  },
  assignment_completion_rate: {
    type: 'float',
    min: 0,
    max: 100,
    message: 'assignment_completion_rate must be 0–100',
  },
  class_participation: {
    type: 'enum',
    values: ['Low', 'Medium', 'High'],
    message: 'Invalid class_participation',
  },
  study_hours_per_day: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'study_hours_per_day must be 0–24',
  },
  self_study_hours: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'self_study_hours must be 0–24',
  },
  private_tuition: {
    type: 'int',
    min: 0,
    max: 1,
    message: 'private_tuition must be 0 or 1',
  },
  online_learning_hours: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'online_learning_hours must be 0–24',
  },
  study_consistency: {
    type: 'enum',
    values: ['Low', 'Medium', 'High'],
    message: 'Invalid study_consistency',
  },
  study_environment: {
    type: 'enum',
    values: ['Quiet', 'Moderate', 'Noisy'],
    message: 'Invalid study_environment',
  },
  study_method: {
    type: 'enum',
    values: ['Flashcards', 'Summarizing', 'Self-Reading', 'Practice Tests', 'Group Study'],
    message: 'Invalid study_method',
  },
  revision_frequency: {
    type: 'enum',
    values: ['Rarely', 'Weekly', 'Daily'],
    message: 'Invalid revision_frequency',
  },
  practice_tests_completed: {
    type: 'int',
    min: 0,
    max: 50,
    message: 'practice_tests_completed must be 0–50',
  },
  notes_quality: {
    type: 'enum',
    values: ['Poor', 'Average', 'Excellent'],
    message: 'Invalid notes_quality',
  },
  sleep_hours: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'sleep_hours must be 0–24',
  },
  sleep_quality: {
    type: 'enum',
    values: ['Poor', 'Fair', 'Good', 'Excellent'],
    message: 'Invalid sleep_quality',
  },
  daily_screen_time: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'daily_screen_time must be 0–24',
  },
  physical_activity_hours: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'physical_activity_hours must be 0–24',
  },
  break_frequency: {
    type: 'enum',
    values: ['Rarely', 'Occasionally', 'Frequently'],
    message: 'Invalid break_frequency',
  },
  stress_level: {
    type: 'int',
    min: 0,
    max: 10,
    message: 'stress_level must be 0–10',
  },
  motivation_level: {
    type: 'enum',
    values: ['Low', 'Medium', 'High'],
    message: 'Invalid motivation_level',
  },
  internet_access: {
    type: 'int',
    min: 0,
    max: 1,
    message: 'internet_access must be 0 or 1',
  },
  device_availability: {
    type: 'enum',
    values: ['None', 'Shared', 'Dedicated'],
    message: 'Invalid device_availability',
  },
  educational_app_usage: {
    type: 'enum',
    values: ['Low', 'Moderate', 'High'],
    message: 'Invalid educational_app_usage',
  },
  online_course_hours: {
    type: 'float',
    min: 0,
    max: 24,
    message: 'online_course_hours must be 0–24',
  },
  exam_difficulty: {
    type: 'enum',
    values: ['Easy', 'Medium', 'Hard'],
    message: 'Invalid exam_difficulty',
  },
  exam_preparation_days: {
    type: 'int',
    min: 0,
    max: 365,
    message: 'exam_preparation_days must be 0–365',
  },
  time_management_score: {
    type: 'float',
    min: 0,
    max: 100,
    message: 'time_management_score must be 0–100',
  },
  exam_anxiety_level: {
    type: 'float',
    min: 0,
    max: 10,
    message: 'exam_anxiety_level must be 0–10',
  },
};

/**
 * Generates express-validator middleware chains from STUDENT_FIELD_RULES.
 * @param {boolean} isCreate - true for POST (studentId & name required), false for PUT (all optional)
 */
const buildStudentValidators = (isCreate) => {
  return Object.entries(STUDENT_FIELD_RULES).map(([field, rule]) => {
    let chain = body(field);

    if (rule.type === 'string') {
      if (isCreate && rule.requiredOnCreate) {
        chain = chain.trim().notEmpty().withMessage(rule.requiredMessage);
      } else {
        chain = chain.optional({ values: 'null' }).trim().notEmpty().withMessage(rule.emptyMessage);
      }
      if (rule.maxLength) {
        chain = chain.isLength({ max: rule.maxLength }).withMessage(rule.message);
      }
      return chain;
    }

    chain = chain.optional({ values: 'null' });

    if (rule.type === 'int') {
      return chain.isInt({ min: rule.min, max: rule.max }).withMessage(rule.message);
    }
    if (rule.type === 'float') {
      return chain.isFloat({ min: rule.min, max: rule.max }).withMessage(rule.message);
    }
    return chain.isIn(rule.values).withMessage(rule.message);
  });
};

/**
 * Validates and coerces a single parsed CSV row against STUDENT_FIELD_RULES.
 * Returns { data, errors } where errors is an array of { field, message }.
 */
const validateStudentRow = (rawRow) => {
  const data = {};
  const errors = [];

  // Allow CSVs exported from the raw ML dataset (which uses student_id) as well as studentId
  const normalizedRow = { ...rawRow };
  if (
    (normalizedRow.studentId === undefined || String(normalizedRow.studentId).trim() === '') &&
    normalizedRow.student_id !== undefined
  ) {
    normalizedRow.studentId = normalizedRow.student_id;
  }

  for (const [field, rule] of Object.entries(STUDENT_FIELD_RULES)) {
    const rawVal = normalizedRow[field];
    const trimmed = rawVal === undefined || rawVal === null ? '' : String(rawVal).trim();

    // Blank cell: fail only if required on create, otherwise leave undefined
    if (trimmed === '') {
      if (rule.requiredOnCreate) {
        errors.push({ field, message: rule.requiredMessage });
      }
      continue;
    }

    if (rule.type === 'string') {
      if (rule.maxLength && trimmed.length > rule.maxLength) {
        errors.push({ field, message: rule.message });
      } else {
        data[field] = trimmed;
      }
      continue;
    }

    if (rule.type === 'int') {
      if (!/^-?\d+$/.test(trimmed)) {
        errors.push({ field, message: rule.message });
        continue;
      }
      const num = Number(trimmed);
      if (num < rule.min || num > rule.max) {
        errors.push({ field, message: rule.message });
      } else {
        data[field] = num;
      }
      continue;
    }

    if (rule.type === 'float') {
      const num = Number(trimmed);
      if (!Number.isFinite(num) || num < rule.min || num > rule.max) {
        errors.push({ field, message: rule.message });
      } else {
        data[field] = num;
      }
      continue;
    }

    if (rule.type === 'enum') {
      if (!rule.values.includes(trimmed)) {
        errors.push({ field, message: rule.message });
      } else {
        data[field] = trimmed;
      }
    }
  }

  return { data, errors };
};

module.exports = {
  STUDENT_FIELD_RULES,
  buildStudentValidators,
  validateStudentRow,
};
