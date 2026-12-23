const express = require("express");
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const {
    fetchAllStudents,
    findStudentById,
    insertFacultyDetailsExcel,
    insertStudentDetailsExcel,
    insertProjectDetailsExcel,
    insertWeekDetailsExcel,
    insertEvaluatorDetailsExcel,
    clearFacultyTable,
    clearStudentTable,
    clearProjectTable,
    clearWeekTable,
    clearAll,
    downloadFacultyDataExcel,
    downloadStudentDataExcel,
    downloadProjectDataExcel,
    downloadWeekDataExcel,
    downloadEvaluationDataExcel,
    fetchStudentReport,
    fetchOverallStudentReport,
    downloadAllReports,
    downloadEvaluatorDataExcel,
    fetchAllStudentsMainPage,
    insertExamDetailsExcel,
    createExam,
    removeExam,
    fetchAllExam,
    fetchOverallEvaluationReport,
    fetchEvaluationReportByEvaluatorId,
    fetchEvaluatorByExamID,
    downloadEvaluationDataExcelByEvaluatorId,
    downloadEvaluationDataPDFByEvaluatorId,
    releaseExamResult,
    unlockEvaluation,
    // lockEvaluation,
    fetchCompanyApprovalRequest,
    updateCompanyApproval,
    projectIdAllocation,
    availableProjectId,
    fetchAllDegreeSemester,
    insertDegreeSemester,
    updateProjectIdFormat,
    takeDBBackup,
    fetchStudentsForProject,
    guideForProject,
    unallocatedStudents,
    allocatedStudents,
    searchProjectById,
    getProjectIdFormat,
    fetchAllStudentsDetails
} = require("../controllers/admin.controller");
const authenticate = require("../middleware/validateToken");
const { adminAuthorization } = require("../middleware/authorization");

const router = express.Router();
router.get("/", (req, res) => {
    res.send("Admin route is working.");
});


router.use(authenticate, adminAuthorization);

router.get("/backup", takeDBBackup); // This will take the backup of the database and upload it to Google Drive.

router.get("/students", fetchAllStudents);
router.get("/student/:id", findStudentById);
router.post(
    "/faculty-details",
    upload.single("file"),
    insertFacultyDetailsExcel
);
router.post(
    "/student-details",
    upload.single("file"),
    insertStudentDetailsExcel
);
router.post(
    "/project-details",
    upload.single("file"),
    insertProjectDetailsExcel
);
router.post(
    "/week-details", 
    upload.single("file"), 
    insertWeekDetailsExcel
);
router.post(
    "/evaluator-details",
    upload.single("file"),
    insertEvaluatorDetailsExcel
);
router.post("/exam-detail",
    upload.single("file"),
    insertExamDetailsExcel
);

router.delete("/faculty", clearFacultyTable);
router.delete("/student", clearStudentTable);
router.delete("/project", clearProjectTable);
router.delete("/week", clearWeekTable);
router.delete("/exam", removeExam);
router.delete("/all", clearAll);

router.get("/faculty-details", downloadFacultyDataExcel);
router.get("/student-details", downloadStudentDataExcel);
router.get("/project-details", downloadProjectDataExcel);
router.get("/week-details", downloadWeekDataExcel);
router.get("/evaluator-details", downloadEvaluatorDataExcel);
router.get("/report", fetchOverallStudentReport);
router.get("/all-reports", downloadAllReports);
router.get("/fetchStudentReports", fetchAllStudentsMainPage); //This will fetch all the students from the database to the main admin page. which give overview of the students reporting.
router.get("/exam-list", fetchAllExam);
router.get("/fetch-evaluator/:exam_id", fetchEvaluatorByExamID);
router.get("/evaluation-details-xlsx/:exam_id/:evaluator_id", downloadEvaluationDataExcelByEvaluatorId)
router.get("/evaluation-details-pdf/:exam_id/:evaluator_id", downloadEvaluationDataPDFByEvaluatorId)
router.get("/evaluation-details/:exam_id", downloadEvaluationDataExcel);
router.get("/company-approval-request", fetchCompanyApprovalRequest);

router.post("/create-exam", createExam);
router.post("/student-report", fetchStudentReport);
router.post("/allEvaluationReport", fetchOverallEvaluationReport);
router.post("/fetchEvaluationReportByEvaluatorId", fetchEvaluationReportByEvaluatorId);

router.patch("/release-exam-result/:exam_id", releaseExamResult);
router.patch("/unlock-evaluation/:exam_id/:evaluator_id", unlockEvaluation);
router.patch("/company-approval", updateCompanyApproval);
// router.patch("/lock-evaluation/:exam_id/:evaluator_id", lockEvaluation);

router.get("/available-project_id", availableProjectId);
router.patch("/allocate-project_id", projectIdAllocation);

router.get("/degree-semester", fetchAllDegreeSemester);
router.post("/insert-degree-semester", insertDegreeSemester);
router.patch("/update-project-id-format", updateProjectIdFormat);
router.get("/get-project-id-format", getProjectIdFormat);

router.get("/project-students" , fetchStudentsForProject);
router.get("/project-guides" , guideForProject);

// router.get("/unallocated-students" , unallocatedStudents)
// router.get("/allocated-students" , allocatedStudents)
router.get("/search-project", searchProjectById);

router.get("/project-students-details", fetchAllStudentsDetails);
module.exports = router;