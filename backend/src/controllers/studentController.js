const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const { parse } = require('csv-parse/sync');
const Student = require('../models/Student');
const { validateStudentRow } = require('../utils/studentValidator');
const { formatCsvRow } = require('../utils/csvExport');

// Whitelisted fields permitted in GET /api/students?sortBy=...
const ALLOWED_SORT_FIELDS = [
  'latestPredictedScore',
  'name',
  'studentId',
  'attendance_percentage',
  'previous_exam_score',
  'latestRiskLevel',
  'createdAt',
  'updatedAt',
];

// Whitelisted fields clients may set on Student create/update (prevents mass assignment of isSeeded, isSimulated, latestRiskLevel, etc.)
const ALLOWED_STUDENT_FIELDS = [
  'studentId',
  'name',
  'age',
  'gender',
  'education_level',
  'school_type',
  'family_income',
  'parent_education',
  'urban_rural',
  'previous_exam_score',
  'previous_gpa',
  'attendance_percentage',
  'assignment_completion_rate',
  'class_participation',
  'study_hours_per_day',
  'self_study_hours',
  'private_tuition',
  'online_learning_hours',
  'study_consistency',
  'study_environment',
  'study_method',
  'revision_frequency',
  'practice_tests_completed',
  'notes_quality',
  'sleep_hours',
  'sleep_quality',
  'daily_screen_time',
  'physical_activity_hours',
  'break_frequency',
  'stress_level',
  'motivation_level',
  'internet_access',
  'device_availability',
  'educational_app_usage',
  'online_course_hours',
  'exam_difficulty',
  'exam_preparation_days',
  'time_management_score',
  'exam_anxiety_level',
  'latestPredictedScore',
];

const pickAllowedFields = (source, allowedFields) => {
  const picked = {};
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
      picked[field] = source[field];
    }
  }
  return picked;
};

const sendValidationError = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ success: false, message: errors.array()[0].msg });
    return true;
  }
  return false;
};

// Columns included in GET /api/students/export
const EXPORT_COLUMNS = [
  'studentId',
  'name',
  'age',
  'gender',
  'education_level',
  'school_type',
  'family_income',
  'parent_education',
  'urban_rural',
  'previous_exam_score',
  'previous_gpa',
  'attendance_percentage',
  'assignment_completion_rate',
  'class_participation',
  'study_hours_per_day',
  'self_study_hours',
  'private_tuition',
  'online_learning_hours',
  'study_consistency',
  'study_environment',
  'study_method',
  'revision_frequency',
  'practice_tests_completed',
  'notes_quality',
  'sleep_hours',
  'sleep_quality',
  'daily_screen_time',
  'physical_activity_hours',
  'break_frequency',
  'stress_level',
  'motivation_level',
  'internet_access',
  'device_availability',
  'educational_app_usage',
  'online_course_hours',
  'exam_difficulty',
  'exam_preparation_days',
  'time_management_score',
  'exam_anxiety_level',
  'latestPredictedScore',
  'latestRiskLevel',
  'assignedTeacher',
];

/**
 * Shared filter & sort builder used by both getStudents and exportStudents
 * so list queries and CSV exports always match the same teacher scope and filters.
 */
const buildStudentQuery = (req) => {
  const filter = {};

  // Teacher scoping — teacher only sees their own students
  if (req.user.role === 'teacher') {
    filter.assignedTeacher = req.user._id;
  } else if (req.query.assignedTeacher) {
    filter.assignedTeacher = req.query.assignedTeacher;
  }

  if (req.query.riskLevel) {
    filter.latestRiskLevel = req.query.riskLevel;
  }

  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }

  const sortBy = ALLOWED_SORT_FIELDS.includes(req.query.sortBy)
    ? req.query.sortBy
    : 'latestPredictedScore';
  const sortOrderParam = (
    req.query.order ||
    req.query.sortOrder ||
    (sortBy === 'latestPredictedScore' ? 'asc' : 'desc')
  )
    .toString()
    .toLowerCase();
  const order = sortOrderParam === 'desc' ? -1 : 1;

  return { filter, sort: { [sortBy]: order } };
};

/**
 * GET /api/students
 * Query params:
 *   page       (default 1)
 *   limit      (default 10, max 100)
 *   search     (text search on name / studentId)
 *   riskLevel  (High | Medium | Low) — filters on latestRiskLevel
 *   sortBy     (whitelisted field, default latestPredictedScore)
 *   order      (asc | desc, default asc for latestPredictedScore, desc otherwise)
 *
 * Teacher scoping: a teacher sees ONLY their own students (assignedTeacher = their id).
 * Admin sees all students and may pass assignedTeacher as a query param.
 */
const getStudents = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const { filter, sort } = buildStudentQuery(req);

    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('assignedTeacher', 'name email'), // show teacher name, not just ID
      Student.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        students,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/students
 * Creates a student. assignedTeacher is set automatically:
 *   - Teacher: always their own ID (they own the student).
 *   - Admin: can optionally pass assignedTeacher in body; defaults to admin's own ID.
 */
const createStudent = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    // Determine who owns this student
    let assignedTeacher = req.user._id; // default: the creator
    if (req.user.role === 'admin' && req.body.assignedTeacher) {
      assignedTeacher = req.body.assignedTeacher;
    }

    const studentData = pickAllowedFields(req.body, ALLOWED_STUDENT_FIELDS);
    const student = await Student.create({
      ...studentData,
      assignedTeacher, // always overwrite whatever was in body for teachers
    });

    res.status(201).json({
      success: true,
      message: 'Student created',
      data: { student },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/students/:id
 * Teacher: can only view students assigned to them.
 * Admin: can view any student.
 */
const getStudent = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    const student = await Student.findById(req.params.id).populate(
      'assignedTeacher',
      'name email'
    );

    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }

    // Teacher scoping check
    if (
      req.user.role === 'teacher' &&
      student.assignedTeacher._id.toString() !== req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: { student } });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/students/:id
 * Update a student's details.
 * Teachers can only update students assigned to them.
 * Teachers cannot change assignedTeacher — only admins can reassign.
 */
const updateStudent = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    const student = await Student.findById(req.params.id);
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }

    // Teacher scoping check
    if (
      req.user.role === 'teacher' &&
      student.assignedTeacher.toString() !== req.user._id.toString()
    ) {
      return res
        .status(403)
        .json({ success: false, message: 'Access denied' });
    }

    // Pick only whitelisted fields; only admins may reassign assignedTeacher
    const updateData = pickAllowedFields(req.body, ALLOWED_STUDENT_FIELDS);
    if (req.user.role === 'admin' && req.body.assignedTeacher !== undefined) {
      updateData.assignedTeacher = req.body.assignedTeacher;
    }

    // {new: true} returns the updated document, runValidators runs schema rules
    const updated = await Student.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('assignedTeacher', 'name email');

    res.json({ success: true, message: 'Student updated', data: { student: updated } });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/students/:id
 * Admin only (enforced in the route via requireRole middleware).
 */
const deleteStudent = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) {
      return res
        .status(404)
        .json({ success: false, message: 'Student not found' });
    }
    res.json({ success: true, message: 'Student deleted' });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/students/import
 * Imports students from an uploaded CSV file (field name: "file").
 * Validates every row with the shared student rules, inserts valid rows,
 * and returns a per-row error report: { row, field, message }.
 * Teacher-scoped: teachers always own the students they import.
 */
const importStudents = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a CSV file in the "file" field',
      });
    }

    let records;
    try {
      records = parse(req.file.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      });
    } catch (parseErr) {
      return res.status(400).json({
        success: false,
        message: `Invalid CSV format: ${parseErr.message}`,
      });
    }

    if (!Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'CSV file contains no student rows',
      });
    }

    // Determine assignedTeacher (teachers always own imported rows)
    let assignedTeacher = req.user._id;
    if (req.user.role === 'admin' && req.body?.assignedTeacher) {
      if (!mongoose.Types.ObjectId.isValid(req.body.assignedTeacher)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid assignedTeacher ID format',
        });
      }
      assignedTeacher = req.body.assignedTeacher;
    }

    const errors = [];
    const failedRows = new Set();
    const seenStudentIds = new Set();
    const candidates = [];

    records.forEach((rawRow, index) => {
      // Row 1 is the CSV header, so data starts at row 2
      const rowNumber = index + 2;
      const { data, errors: rowErrors } = validateStudentRow(rawRow);

      if (rowErrors.length > 0) {
        failedRows.add(rowNumber);
        for (const err of rowErrors) {
          errors.push({ row: rowNumber, field: err.field, message: err.message });
        }
        return;
      }

      if (seenStudentIds.has(data.studentId)) {
        failedRows.add(rowNumber);
        errors.push({
          row: rowNumber,
          field: 'studentId',
          message: 'Duplicate studentId in CSV',
        });
        return;
      }

      seenStudentIds.add(data.studentId);
      candidates.push({ rowNumber, doc: { ...data, assignedTeacher } });
    });

    // Reject rows whose studentId already exists in MongoDB
    const candidateIds = candidates.map((c) => c.doc.studentId);
    const existingDocs = candidateIds.length
      ? await Student.find({ studentId: { $in: candidateIds } }, 'studentId').lean()
      : [];
    const existingIdSet = new Set(existingDocs.map((d) => d.studentId));

    const docsToInsert = [];
    for (const candidate of candidates) {
      if (existingIdSet.has(candidate.doc.studentId)) {
        failedRows.add(candidate.rowNumber);
        errors.push({
          row: candidate.rowNumber,
          field: 'studentId',
          message: 'studentId already exists',
        });
      } else {
        docsToInsert.push(candidate.doc);
      }
    }

    // Sort errors by row number so the report reads top-to-bottom
    errors.sort((a, b) => a.row - b.row);

    let importedCount = 0;
    if (docsToInsert.length > 0) {
      const inserted = await Student.insertMany(docsToInsert, { ordered: false });
      importedCount = inserted.length;
    }

    const failedCount = failedRows.size;

    res.status(200).json({
      success: true,
      message: `Imported ${importedCount} student(s); ${failedCount} row(s) failed`,
      data: {
        totalRows: records.length,
        importedCount,
        failedCount,
        errors,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/students/export
 * Streams the teacher-scoped, filter-aware student list as a CSV download.
 */
const exportStudents = async (req, res, next) => {
  try {
    if (sendValidationError(req, res)) return;

    const { filter, sort } = buildStudentQuery(req);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students-export.csv"');

    res.write(formatCsvRow(EXPORT_COLUMNS));

    const cursor = Student.find(filter)
      .sort(sort)
      .populate('assignedTeacher', 'name email')
      .cursor();

    for await (const student of cursor) {
      const row = EXPORT_COLUMNS.map((col) => {
        if (col === 'assignedTeacher') {
          return student.assignedTeacher?.name || student.assignedTeacher?.email || '';
        }
        return student[col];
      });
      res.write(formatCsvRow(row));
    }

    res.end();
  } catch (err) {
    if (!res.headersSent) {
      return next(err);
    }
    res.end();
  }
};

module.exports = {
  ALLOWED_SORT_FIELDS,
  getStudents,
  createStudent,
  getStudent,
  updateStudent,
  deleteStudent,
  importStudents,
  exportStudents,
};
