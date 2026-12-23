const express = require('express');
const adminRoute = require('./admin.route');
const studentRoute = require('./student.route');
const facultyRoute = require('./faculty.route');
const authRoute = require('./auth.route');
const evaluatorRoute = require('./evaluator.route')

const router = express.Router();

router.use('/api/admin', adminRoute);
router.use('/api/student', studentRoute);
router.use('/api/faculty', facultyRoute);
router.use('/api/auth', authRoute);
router.use('/api/evaluator', evaluatorRoute);

module.exports = router;