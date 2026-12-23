const express = require("express");
const multer = require("multer");
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const {
    getExamDetails,
    getEvaluationData,
    submitEvaluationData,
    insertEvaluationData,
    lockEvalaution
} = require("../controllers/evaluator.controller");

const authenticate = require("../middleware/validateToken");
const { evaluatorAuthorization } = require("../middleware/authorization");

const router = express.Router();

router.get("/", (req, res) => {
    res.send("Evaluator route is working.");
});

router.use(authenticate, evaluatorAuthorization);

router.get("/exam-details", getExamDetails);
router.get("/evaluation-data", getEvaluationData);

router.post("/evaluation-data", submitEvaluationData);
router.post("/insert-evaluation-data", insertEvaluationData);
router.post("/lock-evaluation", lockEvalaution);

module.exports = router;