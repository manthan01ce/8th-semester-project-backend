const express = require('express');
const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const authenticate = require('../middleware/validateToken');
const { studentAuthorization } = require('../middleware/authorization');
const {
    fetchStudentProjectDetails,
    uploadStudentReport,
    downloadStudentReport,
    examEvalutionReport,
    insertStudentDetails,
    fetchStudentDetails,
    insertStudentProjectDetails,
    updateCompanyDetails,
    requestNewCompany,
    insertConfirmationLetter,
} = require('../controllers/student.controller');

const router = express.Router();

router.get('/', (req, res) => {
    res.send('Student route is working.');
});

router.use(authenticate, studentAuthorization);

router.post('/report', upload.single('file'), uploadStudentReport);
router.post('/student-report', downloadStudentReport);

router.get('/details', fetchStudentProjectDetails);
router.get('/exam-evaluation', examEvalutionReport);
router.get('/student-profile-detail', fetchStudentDetails);

router.post('/student-detail', insertStudentDetails);
router.post('/project-details', insertStudentProjectDetails)
router.post('/request-new-company', requestNewCompany);
router.post('/update-company-details', updateCompanyDetails);

router.post('/insert-confirmation-letter', upload.single('file'), insertConfirmationLetter);

module.exports = router;