const { Op, Sequelize, where } = require("sequelize");
const sequelize = require("../config/db");
const Department = require("../models/Department");
const Institute = require("../models/Institute");
const Student = require("../models/Student");
const Project = require("../models/Project");
const Week = require("../models/Week");
const Report = require("../models/Report");
const Exam = require("../models/Exam");
const Projectrequest = require("../models/Projectdetailsrequest");
const { fetchDep } = require("../models/Studentscoredep");
const { REPORT_STATUS, WEEK_STATUS, STATUS, APPROVAL_STATUS } = require("../utils/constant");
const { when, attempt } = require("joi");
const Examdetails = require("../models/Examdetails");

Department.belongsTo(Institute, { foreignKey: "institute_name" });
Institute.hasMany(Department, { foreignKey: "institute_name" });

const fetchStudentDetailsByFacultyId = async (faculty_id, department_name ,degree , semester_number) => {
    const weeks = await Week.findAll({
        where: {
            department_name,
            degree,
            semester_number
        },
        attributes: ["week_no", "start_date", "end_date"],
    });

    const numberOfWeeks = weeks.length;

    const selectQuery = `
        SELECT
            reports.student_id,
            faculties.faculty_name as faculty_guide_name,         
            reports.week_no,
            reports.submission_status,
            reports.total_marks,
            COALESCE(faculties.faculty_name, 'Not Evaluated') as evaluated_by
        FROM
            students
        LEFT JOIN
            projects
        ON
            students.id = projects.student_id
        LEFT JOIN
            faculties
        ON
            projects.faculty_guide_id = faculties.id
        LEFT JOIN
            reports
        ON
            students.id = reports.student_id
        WHERE
            students.department_name = :departmentName AND
            students.degree = :degree AND
            students.currentsemester = :semester_number AND
            reports.week_no <= :noOfWeek AND
            faculties.id = :facultyId
        ORDER BY
            students.id ASC,
            reports.week_no ASC;
        `;


    const reports = await sequelize.query(selectQuery, {
        replacements: {
            departmentName: department_name,
            degree,
            semester_number,
            noOfWeek: numberOfWeeks,
            facultyId: faculty_id
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    const updatedReports = reports.map((report) => {
        const week = weeks.find((w) => w.week_no === report.week_no);
        const week_status = checkWeekStatus(
            week.start_date,
            week.end_date,
            report.submission_status
        );
        return {
            ...report,
            week_status,
        };
    });

    return updatedReports;
}

const checkWeekStatus = (start_date, end_date, submission_status) => {
    const currentDate = new Date();
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999);
    if (currentDate > endDate) {
        if (
            submission_status === REPORT_STATUS.PENDING
            // submission_status === REPORT_STATUS.SUBMITTED ||
            // submission_status === REPORT_STATUS.RESUBMISSION
        ) {
            return WEEK_STATUS.RED;
        } else if (submission_status === REPORT_STATUS.RESUBMISSION) {
            return WEEK_STATUS.YELLOW;
        } else if (submission_status === REPORT_STATUS.SUBMITTED) {
            return WEEK_STATUS.BLUE;
        } else if (submission_status === REPORT_STATUS.EVALUATED) {
            return WEEK_STATUS.GREEN;
        } else {
            return "x";
        }
    } else if (currentDate >= startDate && currentDate <= endDate) {
        if (submission_status === REPORT_STATUS.PENDING) {
            return WEEK_STATUS.DARK_GREY;
        } else if (submission_status === REPORT_STATUS.EVALUATED) {
            return WEEK_STATUS.GREEN;
        } else if (submission_status === REPORT_STATUS.SUBMITTED) {
            return WEEK_STATUS.BLUE;
        } else if (submission_status === REPORT_STATUS.RESUBMISSION) {
            return WEEK_STATUS.YELLOW;
        } else {
            return "x";
        }
    } else if (currentDate < startDate) {
        return WEEK_STATUS.LIGHT_GREY;
    }
};

const fetchStudentsByFacultyId = async (faculty_id) => {
    const studentsIds = await Project.findAll({
        where: {
            faculty_guide_id: faculty_id,
            status: STATUS.ACTIVE,
        },
        order: [["student_id", "ASC"]],
        attributes: ["student_id"],
    });

    const studentIds = studentsIds.map((student) => student.student_id);

    const students = await Student.findAll({
        where: {
            id: {
                [Op.in]: studentIds,
            },
        },
        attributes: ["id"],
    });

    return students;
};

const fetchStudentDetailsById = async (id) => {
    const customQuery = `
    SELECT
        reports.department_name,
        projects.faculty_guide_id as evaluated_by,
        reports.submission_status,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.evaluation_4,
        reports.total_marks,
        reports.comments as remarks,
        reports.report_link,
        weeks.week_no,
        weeks.start_date,
        weeks.end_date
    FROM
        reports
    INNER JOIN
        weeks
    ON
        reports.week_no = weeks.week_no
    AND
        reports.department_name = weeks.department_name
    INNER JOIN
    projects
    ON
    projects.student_id = reports.student_id
    WHERE
        reports.student_id = :studentId

    ORDER BY reports.week_no ASC;
    `;
    const [student, project, reports] = await Promise.all([
        Student.findOne({
            where: {
                id,
            },
            attributes: ["id", "first_name", "last_name", "department_name"],
        }),
        Project.findOne({
            where: {
                student_id: id,
                status: STATUS.ACTIVE,
            },
            attributes: ["project_id", "project_name", "company_name"],
        }),
        sequelize.query(customQuery, {
            replacements: {
                studentId: id,
            },
            type: Sequelize.QueryTypes.SELECT,
        }),
    ]);

    let marks = 0;
    let total = 0;

    const updatedReports = reports.map((report) => {
        const week_status = checkWeekStatus(
            report.start_date,
            report.end_date,
            report.submission_status
        );
        marks += Number(report.total_marks);
        if (!(week_status == WEEK_STATUS.DARK_GREY || week_status == WEEK_STATUS.LIGHT_GREY || week_status == WEEK_STATUS.BLUE || week_status == WEEK_STATUS.YELLOW)) total += 40;
        return {
            ...report,
            week_status,
        };
    });

    const studentDetails = {
        student: { ...(student.dataValues ? student.dataValues : {}) },
        project: !project
            ? null
            : {
                ...project.dataValues,
            },
        reports: updatedReports,
        marks,
        total,
    };

    return studentDetails;
};

const fetchReportById = async (week_no, student_id) => {
    const customQuery = `
    SELECT
        reports.student_id,
        projects.faculty_guide_id as evaluated_by,
        reports.submission_status,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.evaluation_4,
        reports.comments as remarks,
        reports.total_marks,
        reports.report_link,
        weeks.week_no,
        weeks.start_date,
        weeks.end_date
    FROM
        reports
    INNER JOIN
        weeks
    ON
        reports.week_no = weeks.week_no
    AND
        reports.department_name = weeks.department_name
    INNER JOIN
        projects
    ON
        projects.student_id = reports.student_id
    WHERE
        reports.student_id = :studentId
    AND
        reports.week_no = :weekNo;
    `;

    const report = await sequelize.query(customQuery, {
        replacements: {
            studentId: student_id,
            weekNo: week_no,
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    return report;
};

const setReportStatusResubmission = async (
    week_no,
    student_id,
    faculty_id,
    remarks
) => {
    const report = await Report.update(
        {
            submission_status: REPORT_STATUS.RESUBMISSION,
            comments: remarks,
            evaluated_by: faculty_id,
        },
        {
            where: {
                student_id,
                week_no,
            },
        }
    );
    return report;
};

const updateReportMarks = async (week_no, student_id, faculty_id, data) => {
    const customQuery = `
        UPDATE
            reports
        SET
            evaluation_1 = :evaluation_1,
            evaluation_2 = :evaluation_2,
            evaluation_3 = :evaluation_3,
            evaluation_4 = :evaluation_4,
            total_marks = :total_marks,
            submission_status = :submission_status,
            evaluated_by = :evaluated_by
        WHERE
            week_no = :week_no
        AND
            student_id = :student_id;
    `;
    const report = await sequelize.query(customQuery, {
        replacements: {
            evaluation_1: data.evaluation_1,
            evaluation_2: data.evaluation_2,
            evaluation_3: data.evaluation_3,
            evaluation_4: data.evaluation_4,
            total_marks: data.total_marks,
            submission_status: REPORT_STATUS.EVALUATED,
            evaluated_by: faculty_id,
            week_no,
            student_id,
        },
        type: Sequelize.QueryTypes.UPDATE,
    });

    return report;
};

const fetchStudentReport = async (week_no, student_id) => {
    const customQuery = `
    SELECT
        reports.student_id,
        projects.faculty_guide_id as evaluated_by,
        reports.submission_status,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.evaluation_4,
        reports.comments as remarks,
        reports.total_marks,
        reports.report_link,
        weeks.week_no,
        weeks.start_date,
        weeks.end_date
    FROM
        reports
    INNER JOIN
        weeks
    ON
        reports.week_no = weeks.week_no
    AND
        reports.department_name = weeks.department_name
    INNER JOIN
    projects
    ON
    projects.student_id = reports.student_id
    WHERE
        reports.student_id = :studentId
    AND
        reports.week_no = :weekNo;
    `;

    const report = await sequelize.query(customQuery, {
        replacements: {
            studentId: student_id,
            weekNo: week_no,
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    return report;
};

const fetchExamStudentReport = async (faculty_id, department_name , degree , semester_number) => {

    try {
        const fetchStudentList = await Project.findAll({
            where: {
                faculty_guide_id: faculty_id,
                status: STATUS.ACTIVE,
            },
            attributes: ["student_id"],
        });

        const studentIds = fetchStudentList.map((student) => student.student_id);

        let model = await fetchDep();
        model = model[department_name];

        const fetchExamName = await Exam.findAll({
            where: {
                department_name,
                degree,
                semester_number,
                release: true
            },
            attributes: ["exam_id", "exam_name"]
        });

        let examDetails = await model.findAll({
            where: {
                student_id: {
                    [Op.in]: studentIds,
                },
                lock: 'true'
            }
        });

        examDetails = examDetails.filter((exam) => {
            return fetchExamName.find((examName) => examName.exam_id === exam.exam_id);
        });

        if (examDetails.length === 0) {
            return {
                success: false,
                message: "Exam data not found",
            };
        }
        const studentListLength = examDetails.length;

        const stuEvaluationDetail = {};

        for (let i = 0; i < studentListLength; i++) {
            if (stuEvaluationDetail[examDetails[i].exam_id]) {
                if (stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id]) {
                    total_marks = parseInt(stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id].total_marks) + parseInt(examDetails[i].marks);
                    stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id].marks.push(examDetails[i].marks);
                    stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id].total_marks = total_marks
                } else {
                    stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id] = {
                        student_id: examDetails[i].student_id,
                        present: examDetails[i].present,
                        marks: [examDetails[i].marks],
                        total_marks: examDetails[i].marks,
                        comment: examDetails[i].comment
                    }
                }
            } else {
                stuEvaluationDetail[examDetails[i].exam_id] = {
                    exam_name: fetchExamName.find(exam => exam.exam_id === examDetails[i].exam_id).exam_name,
                }
                stuEvaluationDetail[examDetails[i].exam_id][examDetails[i].student_id] = {
                    student_id: examDetails[i].student_id,
                    present: examDetails[i].present,
                    marks: [examDetails[i].marks],
                    total_marks: examDetails[i].marks,
                    comment: examDetails[i].comment
                }
            }
        }

        return stuEvaluationDetail;
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: "Internal server error",
        }
    }
};

const fetchProjectApprovalList = async (id, department_name , degree , semester_number) => {
    //Future work => Check with counsellor_id 
    //                  if the faculty_guide_id is not allocated to the student then the matched student will be shown in the list

    //Fetch student id which are under this faculty 
    const fetchStudentList = await Project.findAll({
        where: {
            faculty_guide_id: id,
            semester_number,
            degree
        },
    });

    const studentIds = fetchStudentList.map((student) => student.student_id);

    //Only fetch studentIds from the project request table
    const fetchProjectRequst = await Projectrequest.findAll({
        where: {
            student_id: {
                [Op.in]: studentIds
            },
            department_name: department_name,
            semester_number,
            degree
        },
        order: [['id', 'DESC']],
        group: ['student_id', 'id'],
        attributes: ['student_id', 'project_title', 'technology', 'tools', 'project_update_request_date', 'flag_project_detail']
    });

    const studentDetails = {
        pending: [],
        submitted: {},
        approved: {},
        rejected: {}
    }

    for (const student of fetchStudentList) {
        if (student.project_approval_status === APPROVAL_STATUS.PENDING) {
            studentDetails.pending.push(student.student_id);
        } else if (student.project_approval_status === APPROVAL_STATUS.SUBMITTED) {
            studentDetails.submitted[student.student_id] = fetchProjectRequst.find(students => students.student_id === student.student_id)?.dataValues;
            // const projectId = fetchStudentList.find(students => students.student_id === student.student_id).project_id;
            // console.log(projectId);
            // console.log((fetchStudentList.find(students => students.student_id === student.student_id).project_id));
            studentDetails.submitted[student.student_id].project_id = fetchStudentList.find(students => students.student_id === student.student_id).project_id;
        } else if (student.project_approval_status === APPROVAL_STATUS.APPROVED) {
            studentDetails.approved[student.student_id] = fetchProjectRequst.find(students => students.student_id === student.student_id);
        } else if (student.project_approval_status === APPROVAL_STATUS.REJECTED) {
            studentDetails.rejected[student.student_id] = fetchProjectRequst.find(students => students.student_id === student.student_id);
        }
    }

    return studentDetails;
}

const updateProjectApproval = async (id, project_id, approval_status) => {
    try {
        //verify that the following project_id is under the faculty guide
        const verifyProject = await Project.findOne({
            where: {
                project_id: project_id,
                faculty_guide_id: id
            }
        });

        if (!verifyProject) {
            return {
                success: false,
                message: "Project not found"
            }
        }

        if (approval_status === APPROVAL_STATUS.APPROVED) {
            //fetch  the project_title, project_technology, project_tools from the project request table
            const fetchProjectRequst = await Projectrequest.findOne({
                where: {
                    student_id: verifyProject.student_id
                },
                order: [['id', 'DESC']],
            });
            const updateProject = await Project.update(
                {
                    project_name: fetchProjectRequst.project_title,
                    project_title: fetchProjectRequst.project_title,
                    technology: fetchProjectRequst.technology,
                    tools: fetchProjectRequst.tools,
                    project_approval_status: APPROVAL_STATUS.APPROVED
                },
                {
                    where: {
                        project_id: project_id
                    }
                }
            )  
            
            //also update the approval_status in the project request table
            const updateStatusInProjectRequest = await Projectrequest.update(
                {
                    approval_status: APPROVAL_STATUS.APPROVED
                },
                {
                    where: {
                        student_id: verifyProject.student_id
                    }
                }
            )
            
            return {
                success: true,
                message: "Project approval status updated successfully"
            }
        } else if (approval_status === APPROVAL_STATUS.REJECTED) {
            //update the project table with the project_approval_status
            const updateProject = await Project.update(
                {
                    project_approval_status: APPROVAL_STATUS.REJECTED
                },
                {
                    where: {
                        project_id: project_id
                    }
                }
            )

            //also update the approval_status in the project request table
            const updateStatusInProjectRequest = await Projectrequest.update(
                {
                    approval_status: APPROVAL_STATUS.REJECTED
                },
                {
                    where: {
                        project_id: project_id
                    }
                }
            )

            return {
                success: true,
                message: "Project approval status updated successfully"
            }
        }

        return {
            success: false,
            message: "Invalid approval status"
        }
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: "Internal server error"
        }
    }
}

module.exports = {
    fetchStudentsByFacultyId,
    fetchStudentDetailsById,
    fetchReportById,
    setReportStatusResubmission,
    updateReportMarks,
    fetchStudentReport,
    fetchStudentDetailsByFacultyId,
    fetchExamStudentReport,
    fetchProjectApprovalList,
    updateProjectApproval
};