const express = require('express');

const router = express.Router();

const {
    fetchStudentsByFacultyId,
    fetchStudentDetailsById,
    setReportStatusResubmission,
    updateReportMarks,
    fetchStudentReport,
    fetchStudentDetailsByFacultyId,
    fetchExamStudentReport,
    fetchProjectApprovalList,
    updateProjectApproval
} = require('../controllers/faculty.controller');
const authenticate = require('../middleware/validateToken');
const { facultyAuthorization } = require('../middleware/authorization');

router.get('/', (req, res) => {
    res.send('Faculty route is working.');
});

router.use(authenticate, facultyAuthorization);

router.get('/students', fetchStudentsByFacultyId);
router.get('/fetchStudentWithDetails', fetchStudentDetailsByFacultyId);
router.get('/student/:id', fetchStudentDetailsById);
router.post('/student/resubmission/', setReportStatusResubmission);
router.post('/student/evaluate/', updateReportMarks);
router.post('/student-report', fetchStudentReport);

router.get('/ev-student-report', fetchExamStudentReport);

router.get('/project-approval-list', fetchProjectApprovalList);
router.patch('/project-approval', updateProjectApproval);

module.exports = router;
