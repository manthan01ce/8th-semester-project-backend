const path = require("path");
const fs = require("fs");

const {
    fetchStudentsByFacultyId,
    fetchStudentDetailsById,
    fetchReportById,
    setReportStatusResubmission,
    updateReportMarks,
    fetchStudentDetailsByFacultyId,
    fetchExamStudentReport,
    fetchProjectApprovalList,
    updateProjectApproval
} = require("../dao/faculty.dao");
const { REPORT_STATUS } = require("../utils/constant");
const { evaluatorAuthorization } = require("../middleware/authorization");

exports.fetchStudentDetailsByFacultyId = async (req, res) => {
    try {
        const { id } = req.user;
        const department_name = req.department_name;
        const {degree , semester_number} = req.query;

        if(!degree || !semester_number){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide degree and semester."
            })
        }
        const students = await fetchStudentDetailsByFacultyId(id, department_name , degree , semester_number);
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Students fetched successfully",
            data: students,
        });

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Students could not be fetched",
            error: error.message,
        });
    }
};

exports.fetchStudentsByFacultyId = async (req, res) => {
    try {
        const { id } = req.user;
        const students = await fetchStudentsByFacultyId(id);
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Students fetched successfully",
            data: students,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Students could not be fetched",
            error: error.message,
        });
    }
};

exports.fetchStudentDetailsById = async (req, res) => {
    try {
        const id = req.params.id.toUpperCase();
        const student = await fetchStudentDetailsById(id);
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Student Details fetched successfully",
            data: student,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Student Details could not be fetched",
            error: error.message,
        });
    }
};

exports.setReportStatusResubmission = async (req, res) => {
    try {
        const faculty_id = req.user.id;
        const { week_no } = req.body;
        let { student_id } = req.body;
        const { remarks } = req.body;
        student_id = student_id.toUpperCase();
        const currentDate = new Date();
        const report = (await fetchReportById(week_no, student_id))[0];
        const startDate = new Date(report.start_date);
        let endDate = new Date(report.end_date);
        endDate.setHours(23, 59, 59, 999);
        const isBetween = currentDate >= startDate && currentDate <= endDate;

        if (!report) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: "Report not found",
            });
        }
        // else if (!isBetween) {
        //     return res.status(200).json({
        //         success: false,
        //         statusCode: 400,
        //         message:
        //             "Resubmission is allowed only between submission start date and submission end date",
        //     });
        // }
        else if (report.evaluated_by !== faculty_id) {
            return res.status(200).json({
                success: false,
                statusCode: 401,
                message:
                    "You are not authorized to change the status of this report",
            });
        } else {
            switch (report.submission_status) {
                case REPORT_STATUS.RESUBMISSION:
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: "Report is already in resubmission status",
                    });
                case REPORT_STATUS.EVALUATED:
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: "Report is already evaluated",
                    });
                case REPORT_STATUS.PENDING:
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: "Report is not submitted yet",
                    });
                default:
                    break;
            }
        }

        await setReportStatusResubmission(
            week_no,
            student_id,
            faculty_id,
            remarks
        );
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Report status changed successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Report status could not be changed",
            error: error.message,
        });
    }
};

exports.updateReportMarks = async (req, res) => {
    try {
        const faculty_id = req.user.id;

        const {
            week_no,
            evaluation_1,
            evaluation_2,
            evaluation_3,
            evaluation_4,
        } = req.body;
        const student_id = req.body.student_id.toUpperCase();
        const total_marks =
            Number(evaluation_1) +
            Number(evaluation_2) +
            Number(evaluation_3) +
            Number(evaluation_4);
        const report = (await fetchReportById(week_no, student_id))[0];
        const currentDate = new Date();
        const startDate = new Date(report.start_date);
        let endDate = new Date(report.end_date);
        endDate.setHours(23, 59, 59, 999);
        const isBetween = currentDate >= startDate && currentDate <= endDate;

        if (!report) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: "Report not found",
            });
        } else if (!isBetween && report.submission_status === REPORT_STATUS.RESUBMISSION) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message:
                    "Evaluation is only allowed between submission start date and submission end date",
            });
        } else if (report.evaluated_by !== faculty_id) {
            return res.status(200).json({
                success: false,
                statusCode: 401,
                message:
                    "You are not authorized to change the status of this report",
            });
        } else if (report.submission_status === REPORT_STATUS.EVALUATED) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report is already evaluated",
            });
        } else if (report.submission_status === REPORT_STATUS.PENDING) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report is not submitted yet",
            });
        }

        const data = {
            evaluation_1,
            evaluation_2,
            evaluation_3,
            evaluation_4,
            total_marks,
        };

        await updateReportMarks(week_no, student_id, faculty_id, data);
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Report marks updated successfully",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Report marks could not be updated",
            error: error.message,
        });
    }
};

exports.fetchStudentReport = async (req, res) => {
    try {
        const { id } = req.user;
        const week_no = Number(req.body.week_no);
        const student_id = req.body.student_id.toUpperCase();
        const department_name = req.department_name;

        const { student, reports } = await fetchStudentDetailsById(student_id);

        const report = reports.find((report) => report.week_no === week_no);

        if (!student) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Student not found.",
            });
        } else if (student.department_name !== department_name) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "This Student does not belong to your Department.",
            });
        } else if (!report || report.report_link === null) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report not found.",
            });
        } else if (report.evaluated_by !== id) {
            return res.status(200).json({
                success: false,
                statusCode: 401,
                message: "This Student Belongs to Another Faculty.",
            });
        }

        const filePath = path.join(
            process.cwd(),
            "public",
            report.report_link
        );
        if (!fs.existsSync(filePath)) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report not found.",
            });
        }
        const fileName = path.basename(filePath);
        const file = fs.readFileSync(filePath, "binary");

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + fileName
        );
        res.end(file, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};


exports.fetchExamStudentReport = async (req, res) => {
    try {
        const { id } = req.user;
        const department_name = req.department_name;
        const {degree , semester_number} = req.query;

        if (!id || !department_name || !degree || !semester_number) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid input"
            });
        }

        const evalutionReport = await fetchExamStudentReport(id, department_name , degree , semester_number);

        if (!evalutionReport.success && evalutionReport.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: evalutionReport.message
            })
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Report fetched successfully",
            data: evalutionReport
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Report could not be fetched",
            error: error.message,
        });
    }
}

exports.fetchProjectApprovalList = async (req, res) => {
    try {
        const { id } = req.user;
        const department_name = req.department_name;
        const {semester_number , degree} = req.query;

        if(!semester_number || !degree){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide degree and semester_number."
            })
        }

        const projectApprovalList = await fetchProjectApprovalList(id, department_name , degree , semester_number);

        if (!projectApprovalList.success && projectApprovalList.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: projectApprovalList.message
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Project Approval List fetched successfully",
            data: projectApprovalList,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Project Approval List could not be fetched",
            error: error.message,
        });
    }
}

exports.updateProjectApproval = async (req, res) => {
    try {
        const { id } = req.user;
        const { project_id, approval_status } = req.body;

        if(!project_id || !approval_status) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide project_id and approval_status"
            });
        }

        const updatedProjectApproval = await updateProjectApproval(id, project_id, approval_status);
        // console.log("Updated project approval  : ",updatedProjectApproval);

        if (!updatedProjectApproval.success && updatedProjectApproval.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: updatedProjectApproval.message
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Project Approval updated successfully",
            data: updatedProjectApproval,
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Project Approval could not be updated",
            error: error.message,
        });
    }
}