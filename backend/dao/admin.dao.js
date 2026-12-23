const { Op, Sequelize, fn, col, where } = require("sequelize");
const sequelize = require("../config/db");
const Admin = require("../models/Admin");
const Evaluator = require("../models/Evaluators");
const Project = require("../models/Project");
const Faculty = require("../models/Faculty");
const Department = require("../models/Department");
const Student = require("../models/Student");
const Week = require("../models/Week");
const Exam = require("../models/Exam");
const Semester = require("../models/Semester");
const EvaluationMaxScore = require("../models/EvaluationMaxScore");
const Examdetails = require("../models/Examdetails");
const { fetchDep } = require("../models/Studentscoredep");
const {
    REPORT_STATUS,
    WEEK_STATUS,
    EVALUATION_STATUS,
    APPROVAL_STATUS,
} = require("../utils/constant");
const Company = require("../models/Company");
const Company_request_table = require("../models/Companydetailsrequest");

Admin.belongsTo(Department, { foreignKey: "department_name" });
Department.hasMany(Admin, { foreignKey: "department_name" });

const checkWeekStatus = (start_date, end_date, submission_status) => {
    const currentDate = new Date();
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999);
    if (currentDate > endDate) {
        if (submission_status === REPORT_STATUS.PENDING) {
            return WEEK_STATUS.RED;
        } else if (submission_status === REPORT_STATUS.RESUBMISSION) {
            return WEEK_STATUS.YELLOW;
        } else if (submission_status === REPORT_STATUS.SUBMITTED) {
            // Update because based on current date if it was submitted and resubmitted then it should be blue and show the status of submitted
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

const fetchStudentsBySemester = async (
    department_name,
    semester_number,
    degree
) => {
    const students = await Student.findAll({
        where: {
            department_name,
            currentsemester: semester_number,
            degree,
        },
        order: [["id", "ASC"]],
        attributes: ["id"],
    });
    return students;
};

const findStudentById = async (id) => {
    const customQuery = `
    SELECT
        reports.department_name,
        COALESCE(faculties.faculty_name, 'Not Evaluated') as evaluated_by,
        faculties.faculty_name as evaluated_by,
        reports.submission_status,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.evaluation_4,
        reports.total_marks,
        reports.report_link,
        reports.comments as remarks,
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
        reports.department_name = weeks.department_name AND
        reports.semester_number = weeks.semester_number AND
        reports.degree = weeks.degree
    LEFT JOIN
        faculties
    ON
        reports.evaluated_by = faculties.id
    WHERE
        reports.student_id = :studentId
    ORDER BY
        reports.week_no ASC;
    `;
    const [student, project, reports] = await Promise.all([
        Student.findOne({
            where: {
                id,
            },
            attributes: [
                "id",
                "first_name",
                "last_name",
                "department_name",
                "status",
            ],
        }),
        Project.findOne({
            where: {
                student_id: id,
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

    const updatedReports = reports.map((report) => {
        const week_status = checkWeekStatus(
            report.start_date,
            report.end_date,
            report.submission_status
        );
        return {
            ...report,
            week_status,
        };
    });

    const studentDetails = {
        student: { ...student.dataValues },
        project: !project
            ? null
            : {
                  ...project.dataValues,
              },
        reports: updatedReports,
    };

    return studentDetails;
};

const insertevaluatorDetailsExcel = async (evaluatorDetails) => {
    if (evaluatorDetails.length === 0) {
        return [];
    }

    try {
        const exams = await Exam.findOne({
            where: {
                exam_id: evaluatorDetails[0].exam_id,
                department_name: evaluatorDetails[0].department_name,
            },
            attributes: ["exam_id", "release"],
        });

        if (!exams) {
            return {
                success: false,
                message: `Invalid exam ID: ${evaluatorDetails[0].exam_id}`,
            };
        }

        if (exams.release) {
            return {
                success: false,
                message: `Exam result is already released. You cannot add evaluator details.`,
            };
        }

        const findEvaluator = await Evaluator.findAll({
            where: {
                department_name: evaluatorDetails[0].department_name,
            },
            attributes: ["exam_id", "evaluator_id"],
        });

        for (const evaluatordetail of evaluatorDetails) {
            if (
                findEvaluator.some(
                    (evaluator) =>
                        evaluator.evaluator_id === evaluatordetail.evaluator_id
                ) &&
                findEvaluator.some(
                    (evaluator) => evaluator.exam_id === evaluatordetail.exam_id
                )
            ) {
                await Evaluator.update(
                    {
                        evaluator_name: evaluatordetail.evaluator_name,
                        evaluator_email: evaluatordetail.evaluator_email,
                        evaluator_password: evaluatordetail.evaluator_password,
                    },
                    {
                        where: {
                            evaluator_id: evaluatordetail.evaluator_id,
                            exam_id: evaluatordetail.exam_id,
                        },
                    }
                );
            } else if (
                findEvaluator.some(
                    (evaluator) =>
                        evaluator.evaluator_id === evaluatordetail.evaluator_id
                ) &&
                !findEvaluator.some(
                    (evaluator) => evaluator.exam_id === evaluatordetail.exam_id
                )
            ) {
                return {
                    success: false,
                    message: `Evaluator ID => ${evaluatordetail.evaluator_id} already exists for different exam.`,
                };
            } else {
                // findEvaluator.create(evaluatordetail, {
                //     fields: [
                //         "evaluator_id",
                //         "evaluator_name",
                //         "evaluator_email",
                //         "exam_id",
                //         "evaluator_password",
                //         "department_name"
                //     ]
                // });

                await Evaluator.create(evaluatordetail, {
                    fields: [
                        "evaluator_id",
                        "evaluator_name",
                        "evaluator_email",
                        "exam_id",
                        "evaluator_password",
                        "department_name",
                    ],
                });
            }
        }

        return evaluatorDetails;
    } catch (error) {
        console.log(error);
        if (error.parent && error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const fetchevaluatorDetailsByDepartment = async (department_name) => {
    const evaluator = await Evaluator.findAll({
        where: {
            department_name,
        },
        attributes: {
            exclude: [
                "evaluator_id",
                "evaluator_password",
                "created_at",
                "updated_at",
            ],
        },
    });
    return evaluator;
};

const insertFacultyDetailsExcel = async (facultyDetails) => {
    if (facultyDetails.length === 0) {
        return [];
    }

    try {
        const faculty = await Faculty.bulkCreate(facultyDetails, {
            updateOnDuplicate: [
                "faculty_name",
                "email",
                "password",
                "department_name",
            ],
            fields: [
                "id",
                "faculty_name",
                "email",
                "password",
                "department_name",
            ],
        });
        return faculty;
    } catch (error) {
        if (error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const insertProjectDetailsExcel = async (projectDetails) => {
    if (projectDetails.length === 0) {
        return [];
    }

    try {
        const project = await Project.bulkCreate(projectDetails, {
            updateOnDuplicate: [
                "project_id",
                "project_name",
                "company_name",
                "student_id",
                "faculty_guide_id",
                "department_name",
                "semester_number",
                "degree",
            ],
            fields: [
                "project_id",
                "project_name",
                "company_name",
                "student_id",
                "faculty_guide_id",
                "department_name",
                "semester_number",
                "degree"
            ],
        });
        return project;
    } catch (error) {
        console.log(error);
        if (error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const insertStudentDetailsExcel = async (studentDetails) => {
    if (studentDetails.length === 0) {
        return [];
    }
    
    try {
        const updateFields = [
            "first_name",
            "last_name",
            "password",
            "department_name",
            "currentsemester",
            "degree",
        ];

        const student = await Student.bulkCreate(studentDetails, {
            updateOnDuplicate: updateFields,
            fields: [
                "id",
                "first_name",
                "last_name",
                "password",
                "email",
                "department_name",
                "currentsemester",
                "degree",
            ],
        });
        return student;
    } catch (error) {
        if (error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const insertWeekDetailsExcel = async (weekDetails) => {
    try {
        if (weekDetails.length === 0) {
            return [];
        }
        const insertQuery = `
            INSERT INTO weeks (week_no, start_date, end_date, department_name, semester_number , degree, created_at, updated_at)
            VALUES
            ${weekDetails
                .map(
                    (week) =>
                        `(:week_no_${week.week_no}, :start_date_${week.week_no}, :end_date_${week.week_no}, :department_name_${week.week_no}, :semester_number_${week.week_no} , :degree_${week.week_no} , NOW(), NOW())`
                )
                .join(",\n")}
            ON CONFLICT (week_no, department_name , semester_number , degree)
            DO UPDATE SET
                start_date = EXCLUDED.start_date,
                end_date = EXCLUDED.end_date,
                updated_at = NOW()
            RETURNING *;
        `;

        const week = await sequelize.query(insertQuery, {
            replacements: weekDetails.reduce((replacements, week) => {
                replacements[`week_no_${week.week_no}`] = week.week_no;
                replacements[`start_date_${week.week_no}`] = week.start_date;
                replacements[`end_date_${week.week_no}`] = week.end_date;
                replacements[`department_name_${week.week_no}`] = week.department_name;
                replacements[`semester_number_${week.week_no}`] = week.semester_number;
                replacements[`degree_${week.week_no}`] = week.degree;
                return replacements;
            }, {}),
            type: Sequelize.QueryTypes.INSERT,
        });
        return week;
    } catch (error) {
        if (error.parent && error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const createExam = async (exam_json) => {
    try {
        const exisitingExam = await Exam.findOne({
            where: {
                exam_id: exam_json.exam_id,
            },
            attributes: ["exam_id"],
        });

        if (exisitingExam) {
            return {
                success: false,
                message:
                    "Exam name already exists. Please use a different exam name.",
            };
        }

        const exam = await Exam.create(exam_json, {
            returning: true,
        });
        return exam;
    } catch (error) {
        if (error.parent.code && error.parent.code === "21000") {
            return {
                success: false,
                message: "Duplicate Entries Found in Unique Constraint Fields",
            };
        }
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const fetchAllExamByDepartment = async (
    department_name,
    degree,
    semester_number
) => {
    try {
        const exams = await Exam.findAll({
            where: {
                department_name,
                degree,
                semester_number
            },
            attributes: ["exam_id", "exam_name", "noOfEvalCriteria", "release"],
        });

        const evalMarksDetails = await EvaluationMaxScore.findAll({
            where: {
                exam_id: exams.map((exam) => exam.exam_id),
            },
            attributes: ["exam_id", "EvalCriteria", "MaxMarks"],
        });

        const examsWithDetails = exams.map((exam) => {
            const evalDetails = evalMarksDetails
                .filter((detail) => detail.exam_id === exam.exam_id)
                .map((detail) => detail.MaxMarks);
            return {
                ...exam.dataValues,
                evalMaxMarks: evalDetails,
            };
        });

        return examsWithDetails;
    } catch (error) {
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const removeExam = async (exam_id, department_name) => {
    try {
        let exam = await Exam.findOne({
            where: {
                exam_id,
            },
        });
        if (exam && exam.department_name !== department_name) {
            return {
                success: false,
                message:
                    "You are not authorized to delete this exam as you are from different department.",
            };
        }

        const transaction = await sequelize.transaction();
        try {
            exam = await Exam.destroy({
                where: {
                    exam_id,
                    department_name,
                },
                transaction,
            });

            const evaluation = await EvaluationMaxScore.destroy({
                where: {
                    exam_id,
                },
                transaction,
            });

            const evaluator = await Evaluator.destroy({
                where: {
                    exam_id,
                    department_name,
                },
                transaction,
            });

            const examDetails = await Examdetails.destroy({
                where: {
                    exam_id,
                    department_name,
                },
                transaction,
            });

            let model = await fetchDep();
            model = model[department_name];

            const evaluatedData = await model.destroy({
                where: {
                    exam_id,
                },
                transaction,
            });

            await transaction.commit();
            return { exam, evaluator, evaluation, examDetails, evaluatedData };
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const insertExamDetailsExcel = async (
    examDetails,
    exam_id,
    department_name
) => {
    try {
        if (examDetails.length === 0) {
            return [];
        }

        const exam = await Exam.findOne({
            where: {
                exam_id,
                department_name,
            },
            attributes: ["exam_id", "release"],
        });

        if (!exam) {
            return {
                success: false,
                message: `Invalid exam ID: ${exam_id}`,
            };
        }

        if (exam.release) {
            return {
                success: false,
                message: `Exam result is already released. You cannot add exam details.`,
            };
        }

        const exam_data = await Examdetails.bulkCreate(
            examDetails.map((detail) => ({
                ...detail,
                exam_id,
                department_name,
            })),
            {
                updateOnDuplicate: ["evaluator_id"],
                fields: [
                    "project_id",
                    "exam_id",
                    "evaluator_id",
                    "department_name",
                ],
            }
        );

        let model = await fetchDep();
        model = model[department_name];

        const eval_details = await model.findAll({
            where: {
                exam_id,
            },
            attributes: ["exam_id", "project_id", "evaluator_id"],
        });

        for (const examdetail of examDetails) {
            if (
                eval_details.some(
                    (detail) => detail.project_id === examdetail.project_id
                )
            ) {
                await model.update(
                    {
                        evaluator_id: examdetail.evaluator_id,
                    },
                    {
                        where: {
                            project_id: examdetail.project_id,
                            exam_id,
                        },
                    }
                );
            }
            // console.log(examdetail);
        }

        return exam_data;
    } catch (error) {
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const insertEvalMarksDetails = async (exam_id, maxEvalMarks) => {
    try {
        const evalMarksDetails = await EvaluationMaxScore.bulkCreate(
            maxEvalMarks.map((marks, index) => ({
                exam_id,
                EvalCriteria: `E${index + 1}`,
                MaxMarks: marks,
            }))
        );

        return evalMarksDetails;
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const clearFacultyTable = async (department_name) => {
    const deleteQuery = `
        DELETE FROM faculties WHERE 
        department_name = '${department_name}'`;

    const faculty = await sequelize.query(deleteQuery, {
        type: Sequelize.QueryTypes.DELETE,
    });

    return faculty;
};

const fetchEvaluatoridByDepartment = async (department_name) => {
    const evaluator = await Evaluator.findAll({
        where: {
            department_name,
        },
        attributes: ["evaluator_id"],
    });
    return evaluator;
};

const clearStudentTable = async (department_name , semester_number, degree) => {
    const deleteQuery = `
        DELETE FROM students WHERE 
        department_name = '${department_name}' AND
        currentsemester = '${semester_number}' AND
        degree = '${degree}';
    `;

    const student = await sequelize.query(deleteQuery, {
        type: Sequelize.QueryTypes.DELETE,
    });

    return student;
};

const clearProjectTable = async (department_name , semester_number , degree) => {
    const deleteQuery = `
        DELETE FROM projects WHERE
        department_name = '${department_name}' AND
        semester_number = '${semester_number}' AND
        degree = '${degree}';
    `;

    const project = await sequelize.query(deleteQuery, {
        type: Sequelize.QueryTypes.DELETE,
    });

    return project;
};

const clearReportTable = async (department_name , semester_number , degree) => {
    const deleteQuery = `
        DELETE FROM reports WHERE 
        department_name = '${department_name}' AND
        semester_number = '${semester_number}' AND
        degree = '${degree}';
    `;
    const report = await sequelize.query(deleteQuery, {
        type: Sequelize.QueryTypes.DELETE,
    });

    return report;
};

const clearWeekTable = async (department_name , semester_number , degree) => {
    const deleteQuery = `
        DELETE FROM weeks WHERE
        department_name = '${department_name}' AND
        semester_number = '${semester_number}' AND
        degree = '${degree}';
    `;

    const week = await sequelize.query(deleteQuery, {
        type: Sequelize.QueryTypes.DELETE,
    });

    return week;
};

const fetchAllDepartment = async () => {
    const departments = await Department.findAll({
        attributes: ["name"],
    });
    return departments;
};

const fetchAllStudentId = async () => {
    const students = await Student.findAll({
        attributes: ["id"],
    });
    return students;
};

const fetchAllFacultyId = async () => {
    const faculty = await Faculty.findAll({
        attributes: ["id"],
    });
    return faculty;
};

const fetchAllProjectid = async (department_name) => {
    const projects = await Project.findAll({
        where: {
            department_name,
        },
        attributes: ["project_id"],
    });
    return projects;
};

const fetchFacultyIdnFacultyName = async () => {
    const faculty = await Faculty.findAll({
        attributes: ["id", "faculty_name"],
    });
    return faculty;
};

const fetchFacultyDetailsByDepartment = async (department_name) => {
    const faculty = await Faculty.findAll({
        where: {
            department_name,
        },
        attributes: [
            "id",
            "faculty_name",
            "email",
            "department_name",
            "status",
        ],
    });
    return faculty;
};

const fetchStudentDetailsBySemester = async (
    department_name,
    semester_number,
    degree
) => {
    const student = await Student.findAll({
        where: {
            department_name,
            currentsemester: semester_number,
            degree
        },
        attributes: [
            "id",
            "first_name",
            "last_name",
            "email",
            "department_name",
            "status",
        ],
    });
    return student;
};

const fetchProjectDetailsBySemester = async (
    department_name,
    semester_number,
    degree
) => {
    const customQuery = `
        SELECT 
            project.project_id,
            project.project_name,
            project.company_name,
            project.student_id,
            faculties.faculty_name as faculty_guide_name,
            project.department_name,
            project.status
        FROM
            projects as project
        LEFT JOIN
            faculties
        ON
            project.faculty_guide_id = faculties.id
        WHERE
            project.department_name = :departmentName AND
            project.semester_number = :semester_number AND
            project.degree = :degree 
        OR
            project.faculty_guide_id IS NULL;
    `;

    const project = await sequelize.query(customQuery, {
        replacements: {
            departmentName: department_name,
            semester_number,
            degree
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    return project;
};

const fetchWeekDetailsBySemester = async (
    department_name,
    semester_number,
    degree
) => {
    const week = await Week.findAll({
        where: {
            department_name,
            semester_number,    
            degree
        },
        attributes: ["week_no", "start_date", "end_date", "department_name"],
    });
    return week;
};

const fetchStudentReport = async (student_id, week_no) => {
    const selectQuery = `
        SELECT
            reports.report_link
        FROM
            reports
        WHERE
            reports.student_id = :studentId
        AND
            reports.week_no = :weekNo;
    `;
    const report = await sequelize.query(selectQuery, {
        replacements: {
            studentId: student_id,
            weekNo: week_no,
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    return report;
};

const fetchReportsDepartmentWise = async (
    department_name,
    degree,
    semester_number
) => {
    const selectQuery = `
    SELECT
        reports.student_id,
        faculties.faculty_name as faculty_guide_name,         
        reports.week_no,
        reports.submission_status,
        reports.total_marks,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.evaluation_4,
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
        students.currentsemester = :semester_number
    ORDER BY
        students.id ASC,
        reports.week_no ASC;
    `;

    const reports = await sequelize.query(selectQuery, {
        replacements: {
            departmentName: department_name,
            degree,
            semester_number
        },
        type: Sequelize.QueryTypes.SELECT,
    });

    return reports;
};

const fetchAllStudentsMainPage = async (
    department_name,
    degree,
    semester_number
) => {
    const weeks = await Week.findAll({
        where: {
            department_name,
            semester_number,
            degree,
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
            reports.week_no <= :noOfWeek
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
};

const fetchAllEvalutorDetails = async () => {
    const evalDetail = await Evaluator.findAll({
        attributes: ["evaluator_id", "exam_id", "department_name"],
    });

    return evalDetail;
};

/*
const fetchOverallEvaluationReport = async (exam_id, department_name) => {
    const examDetails = await Examdetails.findAll({
        where: {
            exam_id,
            department_name
        },
        attributes: ['project_id', 'evaluator_id']
    })

    let EvaluationData = {}
    let model = await fetchDep();
    model = model[department_name];

    const maxEvalMarks = await EvaluationMaxScore.findAll({
        where: {
            exam_id
        },
        attributes: ['MaxMarks']
    })

    const maxEvallength = maxEvalMarks.length;
    const studentId = await Student.findAll({
        where: {
            department_name,
        },
        attributes: ['id', 'first_name', 'last_name']
    });

    for (const examDetail of examDetails) {
        const evaluatorDetails = await Evaluator.findOne({
            where: {
                evaluator_id: examDetail.evaluator_id,
                department_name,
            },
            attributes: ['evaluator_name']
        });
        
        const projectsData = await Project.findAll({
            where: {
                project_id: examDetail.project_id,
                department_name
            },
            attributes: ['project_id', 'student_id']
        })

        for (const projectData of projectsData) {
            const evaluationData = await model.findAll({
                where: {
                    exam_id,
                    project_id: projectData.project_id,
                    student_id: projectData.student_id,
                },
                order: [["evalcriteria", "ASC"]]
            })

            if (evaluationData.length === 0) {
                EvaluationData[projectData.student_id] = {
                    student_name: studentId.find((student) => student.id === projectData.student_id).first_name + ' ' + studentId.find((student) => student.id === projectData.student_id).last_name,
                    project_id: projectData.project_id,
                    present: '',
                    marks: Array(maxEvallength).fill(0),
                    comment: '',
                    evaluator_id: examDetail.evaluator_id,
                    evaluated_by: evaluatorDetails.evaluator_name,
                    evaluation_status: EVALUATION_STATUS.PENDING,
                    lock: false
                }
            }

            for (const data of evaluationData) {
                if (EvaluationData[projectData.student_id]) {
                    EvaluationData[projectData.student_id].marks.push(data.marks)
                } else {
                    EvaluationData[projectData.student_id] = {
                        student_name: studentId.find((student) => student.id === projectData.student_id).first_name + ' ' + studentId.find((student) => student.id === projectData.student_id).last_name,
                        project_id: projectData.project_id,
                        present: data.present,
                        marks: [data.marks],
                        comment: data.comment,
                        evaluated_by: data.evaluated_by,
                        evaluator_id: data.evaluator_id,
                        evaluation_status: EVALUATION_STATUS.EVALUATED,
                        lock: data.lock
                    }
                }
            }
        }
    }

    return { EvaluationData, maxEvallength };
} 
    
*/

const binarySearch = async (array, target) => {
    let left = 0;
    let right = array.length - 1;

    while (left <= right) {
        const mid = Math.floor((left + right) / 2);

        if (array[mid] === target) {
            return mid; // Target found
        } else if (array[mid] < target) {
            left = mid + 1; // Search in the right half
        } else {
            right = mid - 1; // Search in the left half
        }
    }

    return -1; // Target not found
};

const fetchOverallEvaluationReport = async (exam_id, department_name) => {
    let EvaluationData = {};
    let maxEvallength = 0;
    let model = await fetchDep();
    model = model[department_name];

    const isResultDeclared = await Exam.findOne({
        where: {
            exam_id,
            department_name,
        },
        attributes: ["release"],
    });

    const evaluatorDetails = await Evaluator.findAll({
        where: {
            exam_id,
            department_name,
        },
        attributes: ["evaluator_id", "evaluator_name"],
    });

    const maxEvalMarks = await EvaluationMaxScore.findAll({
        where: {
            exam_id,
        },
        attributes: ["MaxMarks"],
    });

    maxEvallength = maxEvalMarks.length;

    const resultDetails = await model.findAll({
        where: {
            exam_id,
        },
        attributes: [
            "project_id",
            "student_id",
            "evaluator_id",
            "marks",
            "comment",
            "present",
            "lock",
        ],
    });

    if (isResultDeclared && isResultDeclared.release) {
        EvaluationData = resultDetails.reduce((acc, data) => {
            const studentId = data.student_id;
            const projectId = data.project_id;

            if (!acc[studentId]) {
                acc[studentId] = {
                    project_id: projectId,
                    present: data.present,
                    marks: [],
                    comment: data.comment,
                    evaluator_id: data.evaluator_id,
                    evaluated_by:
                        evaluatorDetails.find(
                            (evaluator) =>
                                evaluator.evaluator_id === data.evaluator_id
                        )?.evaluator_name || "",
                    evaluation_status: EVALUATION_STATUS.EVALUATED,
                    lock: data.lock,
                };
            }

            acc[studentId].marks.push(data.marks);

            return acc;
        }, {});
    } else {
        const findProjectIds = await Examdetails.findAll({
            where: {
                exam_id,
                department_name,
            },
            attributes: ["project_id"],
        });

        const studentIds = await Project.findAll({
            where: {
                department_name,
            },
            attributes: ["project_id", "student_id"],
            order: [["project_id", "ASC"]],
        });

        const superSetProjectIds = resultDetails.map((data) => data.project_id);
        const subSetProjectIds = findProjectIds.map(
            (project) => project.project_id
        );

        let j = 0;
        for (let i = 0; i < subSetProjectIds.length; i++) {
            if (superSetProjectIds[i] === subSetProjectIds[j]) {
                EvaluationData = resultDetails.reduce((acc, data) => {
                    const studentId = data.student_id;
                    const projectId = data.project_id;

                    if (!acc[studentId]) {
                        acc[studentId] = {
                            student_name: "",
                            project_id: projectId,
                            present: data.present,
                            marks: [],
                            comment: data.comment,
                            evaluator_id: data.evaluator_id,
                            evaluated_by:
                                evaluatorDetails.find(
                                    (evaluator) =>
                                        evaluator.evaluator_id ===
                                        data.evaluator_id
                                )?.evaluator_name || "",
                            evaluation_status: EVALUATION_STATUS.EVALUATED,
                            lock: data.lock,
                        };
                    }

                    acc[studentId].marks.push(data.marks);

                    return acc;
                }, {});
                i++;
                j++;
            } else {
                let flag = false;
                for (let k = 0; k < studentIds.length; k++) {
                    if (
                        studentIds[k].project_id !== subSetProjectIds[j] &&
                        flag === true
                    ) {
                        break;
                        //Start working from here by checking the output on the website as all the data of examdetails is not desplayed so start to fix this bug.
                    } else if (
                        studentIds[k].project_id === subSetProjectIds[j] &&
                        flag === false
                    ) {
                        flag = true;
                        EvaluationData[studentIds[k].student_id] = {
                            project_id: findProjectIds[j].project_id,
                            present: "",
                            marks: Array(maxEvallength).fill(0),
                            comment: "",
                            evaluator_id: findProjectIds[j].evaluator_id,
                            evaluated_by:
                                evaluatorDetails.find(
                                    (evaluator) =>
                                        evaluator.evaluator_id ===
                                        findProjectIds[j].evaluator_id
                                )?.evaluator_name || "",
                            evaluation_status: EVALUATION_STATUS.PENDING,
                            lock: false,
                        };
                    }
                }
            }
            i++;
        }
    }

    return { EvaluationData, maxEvallength };
};

const fetchEvaluationReportByEvaluatorId = async (
    exam_id,
    evaluator_id,
    department_name
) => {
    const examDetails = await Examdetails.findAll({
        where: {
            exam_id,
            evaluator_id,
            department_name,
        },
        attributes: ["project_id", "evaluator_id"],
    });

    if (examDetails.length === 0) {
        return {
            success: false,
            message: "No data found for the given evaluator.",
        };
    }

    let EvaluationData = {};
    let model = await fetchDep();
    model = model[department_name];

    const maxEvalMarks = await EvaluationMaxScore.findAll({
        where: {
            exam_id,
        },
        attributes: ["MaxMarks"],
    });

    const evaluatorDetails = await Evaluator.findOne({
        where: {
            evaluator_id,
            department_name,
        },
        attributes: ["evaluator_id", "evaluator_name"],
    });

    if (!evaluatorDetails) {
        return {
            success: false,
            message: "No data found for the given evaluator.",
        };
    }

    const lockStatus = await model.findOne({
        where: {
            exam_id,
            evaluator_id,
        },
        attributes: ["lock"],
    });

    if (!lockStatus) {
        return {
            success: false,
            message: "No data found for the given evaluator.",
        };
    }

    // EvaluationData.lock = lockStatus;

    const maxEvallength = maxEvalMarks.length;
    const studentId = await Student.findAll({
        where: {
            department_name,
        },
        attributes: ["id", "first_name", "last_name"],
    });

    for (const examDetail of examDetails) {
        const projectsData = await Project.findAll({
            where: {
                project_id: examDetail.project_id,
                department_name,
            },
            attributes: ["project_id", "student_id"],
        });

        for (const projectData of projectsData) {
            const evaluationData = await model.findAll({
                where: {
                    exam_id,
                    project_id: projectData.project_id,
                    evaluator_id: examDetail.evaluator_id,
                    student_id: projectData.student_id,
                },
                order: [["evalcriteria", "ASC"]],
            });

            if (evaluationData.length === 0) {
                EvaluationData[projectData.student_id] = {
                    student_name:
                        studentId.find(
                            (student) => student.id === projectData.student_id
                        ).first_name +
                        " " +
                        studentId.find(
                            (student) => student.id === projectData.student_id
                        ).last_name,
                    project_id: projectData.project_id,
                    present: "",
                    marks: Array(maxEvallength).fill(0),
                    comment: "",
                    evaluator_id: examDetail.evaluator_id,
                    evaluated_by: evaluatorDetails.evaluator_name,
                    evaluation_status: EVALUATION_STATUS.PENDING,
                    lock: false,
                };
            }

            for (const data of evaluationData) {
                if (EvaluationData[projectData.student_id]) {
                    EvaluationData[projectData.student_id].marks.push(
                        data.marks
                    );
                } else {
                    EvaluationData[projectData.student_id] = {
                        student_name:
                            studentId.find(
                                (student) =>
                                    student.id === projectData.student_id
                            ).first_name +
                            " " +
                            studentId.find(
                                (student) =>
                                    student.id === projectData.student_id
                            ).last_name,
                        project_id: projectData.project_id,
                        present: data.present,
                        marks: [data.marks],
                        comment: data.comment,
                        evaluator_id: data.evaluator_id,
                        evaluated_by: data.evaluated_by,
                        lock: data.lock,
                    };
                }
            }
        }
    }

    return { EvaluationData, maxEvallength };
};

const fetchEvaluatorByExamID = async (exam_id, department_name) => {
    const evaluator = await Evaluator.findAll({
        where: {
            exam_id,
            department_name,
        },
        attributes: ["evaluator_id", "evaluator_name"],
    });

    if (!evaluator) {
        return {
            success: false,
            messages: "No evaluator found for the given exam.",
        };
    }

    let model = await fetchDep();
    model = model[department_name];

    const modelData = await model.findAll({
        where: {
            exam_id,
        },
        attributes: ["evaluator_id", "lock"],
        group: ["evaluator_id", "lock"],
    });

    const evaluatorData = evaluator.map((evaluator) => {
        const data = modelData.find(
            (model) => model.evaluator_id === evaluator.evaluator_id
        );
        return {
            evaluator_id: evaluator.evaluator_id,
            evaluator_name: evaluator.evaluator_name,
            lock: data ? data.lock : false,
        };
    });

    return evaluatorData;
};

const fetchEvalutorDetails = async (department_name) => {
    const evaluator = await Evaluator.findAll({
        where: {
            department_name,
        },
    });

    return evaluator;
};

const releaseExamResult = async (exam_id, department_name) => {
    let model = await fetchDep();
    model = model[department_name];

    const examDetails = await Examdetails.findAll({
        where: {
            exam_id,
            department_name,
        },
        attributes: ["project_id"],
    });

    const evalutionData = await model.findAll({
        where: {
            exam_id,
        },
        attributes: ["project_id", "lock"],
    });

    const examProjectIds = examDetails.map((detail) => detail.project_id);
    const evaluationProjectIds = evalutionData.map((data) => data.project_id);

    const allEntriesExist = examProjectIds.every((projectId) =>
        evaluationProjectIds.includes(projectId)
    );

    if (!allEntriesExist) {
        return {
            success: false,
            message: "Evaluate all the projects before releasing the result.",
        };
    }

    if (evalutionData.some((data) => !data.lock)) {
        return {
            success: false,
            message:
                "Please lock all the evaluation before releasing the result.",
        };
    }

    const exam = await Exam.update(
        {
            release: true,
        },
        {
            where: {
                exam_id,
                department_name,
            },
        }
    );

    return exam;
};

const unlockEvaluation = async (inputData) => {
    let model = await fetchDep();
    model = model[inputData.department_name];

    //verify that exam is released or not if released then send the return statment or else proceed further
    const exam = await Exam.findOne({
        where: {
            exam_id: inputData.exam_id,
            department_name: inputData.department_name,
        },
        attributes: ["release"],
    });

    if (exam.release) {
        return {
            success: false,
            message:
                "Exam result is already released. You cannot modify the lock status.",
        };
    }

    const isLocked = await model.findOne({
        where: {
            exam_id: inputData.exam_id,
            evaluator_id: inputData.evaluator_id,
        },
        attributes: ["lock"],
    });

    if (isLocked && !isLocked.lock) {
        return {
            success: false,
            message: "Evaluation is not locked yet.",
        };
    }

    const evaluationData = await model.update(
        {
            lock: false,
        },
        {
            where: {
                exam_id: inputData.exam_id,
                evaluator_id: inputData.evaluator_id,
            },
        }
    );

    return evaluationData;
};

/* const lockEvaluation = async (inputData) => {
    const exam = await Exam.findOne({
        where: {
            exam_id: inputData.exam_id,
            department_name: inputData.department_name
        },
        attributes: ['release']
    });

    if(exam.release) {
        return {
            success: false,
            message: 'Exam result is already released. You cannot modify the lock status.'
        }
    }

    let model = await fetchDep();
    model = model[inputData.department_name];

    //now verify that the selected evalutor has evlauted all the projects or not
    let projectList = await Examdetails.findAll({
        where: {
            evaluator_id: inputData.evaluator_id,
            exam_id: inputData.exam_id,
            department_name: inputData.department_name
        },
        attributes: ['project_id']
    });

    if(projectList.length === 0) {
        return {
            success: false,
            message: 'No evaluation is given to this evaluator.'
        }
    }

    //now verify that all the project in the list are in model table
    projectList = projectList.map(project => project.project_id);
    const evaluationData = await model.findAll({
        where: {
            exam_id: inputData.exam_id,
            evaluator_id: inputData.evaluator_id
        },
        attributes: ['project_id']
    });

    const evaluationProjectIds = evaluationData.map(data => data.project_id);
    const allEntriesExist = projectList.every(projectId => evaluationProjectIds.includes(projectId));

    if (!allEntriesExist) {
        return {
            success: false,
            message: 'Evaluator has not evaluated all the projects. Please evaluate all the projects before locking the evaluation.'
        }
    }

    const evaluation = await model.update({
        lock: true
    }, {
        where: {
            exam_id: inputData.exam_id,
            evaluator_id: inputData.evaluator_id
        }
    });

    return evaluation;
} */

const fetchCompanyApprovalRequest = async (department_name) => {
    try {
        const studentList = await Student.findAll({
            where: {
                department_name: department_name,
            },
            attributes: ["id"],
        });

        const company_details = await Company.findAll({
            where: {
                department_name: department_name,
                flag_company_details: APPROVAL_STATUS.APPROVED,
            },
        });

        //fetech only latest entry from the each company_request_table for every student_id
        const company_request = await Company_request_table.findAll({
            where: {
                department_name: department_name,
            },
            order: [["id", "DESC"]],
            // group: ['student_id', 'id']
        });

        const studentDetails = {
            pending: [],
            submitted: {},
            approved: {},
            rejected: {},
        };

        const approvedStudentIds = company_details.map((company) => company.student_id);
        
        company_details.forEach((company) => {
            studentDetails.approved[company.student_id] = company;
        });

        const submittedRequests = {};
        const rejectedRequests = {};

        const requestsByStudent = {};
        company_request.forEach(request => {
            if (!requestsByStudent[request.student_id]) {
                requestsByStudent[request.student_id] = [];
            }
            requestsByStudent[request.student_id].push(request);
        });

        Object.keys(requestsByStudent).forEach(studentId => {
            const studentRequests = requestsByStudent[studentId];
            
            // Find latest submitted request
            const latestSubmitted = studentRequests.find(request => 
                request.flag_company_details === APPROVAL_STATUS.SUBMITTED
            );
            
            if (latestSubmitted) {
                submittedRequests[studentId] = latestSubmitted;
            }

            // Find all rejected requests and mark the latest one
            const rejectedRequestsForStudent = studentRequests.filter(request => 
                request.flag_company_details === APPROVAL_STATUS.REJECTED
            );
            
            if (rejectedRequestsForStudent.length > 0) {
                // Add all rejected requests but mark the latest one
                rejectedRequestsForStudent.forEach((request, index) => {
                    const requestWithLatestFlag = {
                        ...request.dataValues,
                        is_latest: index === 0 // First one is latest due to DESC order
                    };
                    
                    if (!rejectedRequests[studentId]) {
                        rejectedRequests[studentId] = [];
                    }
                    rejectedRequests[studentId].push(requestWithLatestFlag);
                });
            }
        });

        // Assign submitted requests
        Object.keys(submittedRequests).forEach(studentId => {
            studentDetails.submitted[studentId] = submittedRequests[studentId];
        });

        // Assign rejected requests
        Object.keys(rejectedRequests).forEach(studentId => {
            studentDetails.rejected[studentId] = rejectedRequests[studentId];
        });

        // Find pending students (students with no requests at all)
        const studentsWithRequests = new Set([
            ...Object.keys(submittedRequests),
            ...Object.keys(rejectedRequests),
            ...approvedStudentIds.map(id => id.toString())
        ]);

        studentList.forEach(student => {
            if (!studentsWithRequests.has(student.id.toString())) {
                studentDetails.pending.push(student.id);
            }
        });



        // for (const student_id of studentList) {
        //     if (
        //         !company_request.some(
        //             (request) => request.student_id === student_id.id
        //         )
        //     ) {
        //         studentDetails.pending.push(student_id.id);
        //     } else if (
        //         company_request.some(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.SUBMITTED
        //         )
        //     ) {
        //         studentDetails.submitted[student_id.id] = company_request.find(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.SUBMITTED
        //         );
        //     } else if (
        //         company_request.some(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.APPROVED
        //         )
        //     ) {
        //         studentDetails.approved[student_id.id] = company_details.find(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.APPROVED
        //         );
        //     } else if (
        //         company_request.some(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.REJECTED
        //         )
        //     ) {
        //         studentDetails.rejected[student_id.id] = company_request.find(
        //             (request) =>
        //                 request.student_id === student_id.id &&
        //                 request.flag_company_details ===
        //                     APPROVAL_STATUS.REJECTED
        //         );
        //     }
        // }
        // // console.log("rejected req : ",studentDetails.rejected);
        return studentDetails;
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const updateCompanyApproval = async (
    company_id,
    student_id,
    company_approval,
    department_name,
    comment
) => {
    try {
        const fetchComFromCompany = await Company.findOne({
            where: {
                student_id: student_id,
            },
            attributes: ["flag_company_details"],
        });

        const fetchComFromCompany_request = await Company_request_table.findOne(
            {
                where: {
                    id: company_id,
                },
                attributes: [
                    "company_name",
                    "company_website",
                    "company_address",
                    "company_city",
                    "company_pincode",
                    "company_contact",
                    "joining_date",
                    "number_of_employees",
                    "no_of_branch_and_location",
                    "head_office_address",
                    "contacted_person_name",
                    "contacted_person_contact",
                    "contacted_person_email",
                    "HR_name",
                    "HR_email",
                    "HR_contact",
                    "client_of_company",
                    "how_you_get",
                    "reason_to_join",
                    "external_guide_name",
                    "external_guide_contact",
                    "external_guide_email",
                    "stipend",
                    "company_update_request_date",
                    "flag_company_details",
                    "technology",
                    "current_company_project",
                ],
                order: [["id", "DESC"]],
            }
        );

        // console.log("Rejection Reason : ", comment);
        // console.log(fetchComFromCompany_request);
        if (!fetchComFromCompany_request) {
            return {
                success: false,
                message: "No request found for the given student id.",
            };
        }

        if (
            fetchComFromCompany &&
            company_approval === APPROVAL_STATUS.APPROVED
        ) {
            const updateInCompany = await Company.update(
                {
                    company_name: fetchComFromCompany_request.company_name,
                    company_website:
                        fetchComFromCompany_request.company_website,
                    company_address:
                        fetchComFromCompany_request.company_address,
                    company_city: fetchComFromCompany_request.company_city,
                    company_pincode:
                        fetchComFromCompany_request.company_pincode,
                    company_contact:
                        fetchComFromCompany_request.company_contact,
                    joining_date: fetchComFromCompany_request.joining_date,
                    number_of_employees:
                        fetchComFromCompany_request.number_of_employees,
                    no_of_branch_and_location:
                        fetchComFromCompany_request.no_of_branch_and_location,
                    head_office_address:
                        fetchComFromCompany_request.head_office_address,
                    contacted_person_name:
                        fetchComFromCompany_request.contacted_person_name,
                    contacted_person_contact:
                        fetchComFromCompany_request.contacted_person_contact,
                    contacted_person_email:
                        fetchComFromCompany_request.contacted_person_email,
                    HR_name: fetchComFromCompany_request.HR_name,
                    HR_email: fetchComFromCompany_request.HR_email,
                    HR_contact: fetchComFromCompany_request.HR_contact,
                    client_of_company:
                        fetchComFromCompany_request.client_of_company,
                    how_you_get: fetchComFromCompany_request.how_you_get,
                    reason_to_join: fetchComFromCompany_request.reason_to_join,
                    external_guide_name:
                        fetchComFromCompany_request.external_guide_name,
                    external_guide_contact:
                        fetchComFromCompany_request.external_guide_contact,
                    external_guide_email:
                        fetchComFromCompany_request.external_guide_email,
                    stipend: fetchComFromCompany_request.stipend,
                    flag_company_details: APPROVAL_STATUS.APPROVED,
                    comment: comment,
                    technology: fetchComFromCompany_request.technology,
                    current_company_project:
                        fetchComFromCompany_request.current_company_project,
                },
                {
                    where: {
                        student_id: student_id,
                    },
                }
            );

            const updateInCompany_req = await Company_request_table.update(
                {
                    flag_company_details: APPROVAL_STATUS.APPROVED,
                    comment: comment,
                },
                {
                    where: {
                        id: company_id,
                    },
                }
            );

            return {
                success: true,
                message: "Company Request Approved.",
            };
        } else if (
            fetchComFromCompany &&
            company_approval === APPROVAL_STATUS.REJECTED
        ) {
            const updateInCompany = await Company.update({
                flag_company_details: APPROVAL_STATUS.REJECTED,
                comment : comment,
            }, {
                where: {
                    student_id: student_id
                }
            });

            const updateInCompany_req = await Company_request_table.update(
                {
                    flag_company_details: APPROVAL_STATUS.REJECTED,
                    comment: comment,
                },
                {
                    where: {
                        id: company_id,
                    },
                }
            );


            return {
                success: true,
                message: "Company Request Reject.",
            };
        } else {
            const updateInCompany = await Company.create({
                student_id: student_id,
                company_name: fetchComFromCompany_request.company_name,
                company_website: fetchComFromCompany_request.company_website,
                company_address: fetchComFromCompany_request.company_address,
                company_city: fetchComFromCompany_request.company_city,
                company_pincode: fetchComFromCompany_request.company_pincode,
                company_contact: fetchComFromCompany_request.company_contact,
                joining_date: fetchComFromCompany_request.joining_date,
                number_of_employees:
                    fetchComFromCompany_request.number_of_employees,
                no_of_branch_and_location:
                    fetchComFromCompany_request.no_of_branch_and_location,
                head_office_address:
                    fetchComFromCompany_request.head_office_address,
                contacted_person_name:
                    fetchComFromCompany_request.contacted_person_name,
                contacted_person_contact:
                    fetchComFromCompany_request.contacted_person_contact,
                contacted_person_email:
                    fetchComFromCompany_request.contacted_person_email,
                HR_name: fetchComFromCompany_request.HR_name,
                HR_email: fetchComFromCompany_request.HR_email,
                HR_contact: fetchComFromCompany_request.HR_contact,
                client_of_company:
                    fetchComFromCompany_request.client_of_company,
                how_you_get: fetchComFromCompany_request.how_you_get,
                reason_to_join: fetchComFromCompany_request.reason_to_join,
                external_guide_name:
                    fetchComFromCompany_request.external_guide_name,
                external_guide_contact:
                    fetchComFromCompany_request.external_guide_contact,
                external_guide_email:
                    fetchComFromCompany_request.external_guide_email,
                stipend: fetchComFromCompany_request.stipend,
                flag_company_details: company_approval,
                department_name: department_name,
                comment: comment,
                technology: fetchComFromCompany_request.technology,
                current_company_project:
                    fetchComFromCompany_request.current_company_project,
            });

            const updateInCompany_req = await Company_request_table.update(
                {
                    flag_company_details: company_approval,
                    comment: comment,
                },
                {
                    where: {
                        id: company_id,
                    },
                }
            );

            return {
                success: true,
                message: "Company details updated successfully",
            };
        }
    } catch (error) {
        console.log(error);
        return {
            success: false,
            messages: error,
        };
    }
};

const updateSemesterProjectIdFormat = async (
    department_name,
    degree,
    semester_number,
    new_project_id_format
) => {
    try {
        // First check if record exists
        const existingRecord = await Semester.findOne({
            where: {
                department_name,
                degree,
                semester_number,
            },
        });

        if (existingRecord) {
            // If record exists, update it
            const [updatedRows] = await Semester.update(
                { project_id_format: new_project_id_format },
                {
                    where: {
                        department_name,
                        degree,
                        semester_number,
                    },
                }
            );

            return {
                success: true,
                message: "Project ID format updated successfully.",
            };
        } else {
            // If record doesn't exist, create new record
            await Semester.create({
                department_name,
                degree,
                semester_number,
                project_id_format: new_project_id_format,
            });

            return {
                success: true,
                message: "Project ID format created successfully.",
            };
        }
    } catch (error) {
        console.error(error);
        return { success: false, message: error.message };
    }
};

// const projectIdAllocation = async (id, project_id, student_id, department_name) => {
//     try {
//         const project = await Project.findAll({
//             where: {
//                 project_id,
//                 department_name
//             },
//             attributes: ['student_id', 'project_id']
//         });

//         if (project) {
//             return {
//                 success: false,
//                 message: 'Project ID already exists. Please use a different project ID.'
//             }
//         }

//         const projectDetails = await Project.create({
//             project_id,
//             student_id,
//             department_name
//         });

//         return projectDetails;
//     } catch (error) {
//         console.log(error);
//         return {
//             success: false,
//             message: `${error.message.charAt(0).toUpperCase() +
//                 error.message.slice(1)
//                 }: ${error.value}`,
//         };
//     }
// }
const projectIdAllocation = async (
    student_list,
    department_name,
    project_id,
    degree,
    semester_number,
    faculty_guide_id
) => {
    try {
        let finalProjectId = project_id;

        if (project_id && /^\d+$/.test(project_id)) {
            const prefix = await getProjectIdFormat(
                department_name,
                degree,
                semester_number
            );
            if (!prefix) {
                return {
                    success: false,
                    message:
                        "Project ID format not found for this department/degree/semester.",
                };
            }
            finalProjectId = prefix + project_id.padStart(3, "0");
        }

        if (project_id && !/^\d+$/.test(project_id)) {
            const prefix = await getProjectIdFormat(
                department_name,
                degree,
                semester_number
            );
            if (!project_id.startsWith(prefix)) {
                return {
                    success: false,
                    message: `Project ID must start with the format: ${prefix}`,
                };
            }
        }

        for (const student_id of student_list) {
            const existingProject = await Project.findOne({
                where: { student_id, department_name },
            });

            if (!existingProject) {
                if (finalProjectId === null && faculty_guide_id === null) {
                    return {
                        success: false,
                        message:
                            "Project ID or guide ID must be provided or student must have existing allocation.",
                    };
                }

                const newData = {
                    student_id,
                    department_name,
                    project_id: finalProjectId ?? null,
                    faculty_guide_id: faculty_guide_id ?? null,
                    degree,
                    semester_number,
                };
                await Project.create(newData);
            } else {
                if (finalProjectId === null && faculty_guide_id === null) {
                    await existingProject.destroy();
                } else {
                    const updateData = {};

                    if (finalProjectId !== null) {
                        updateData.project_id = finalProjectId;
                    }

                    if (faculty_guide_id !== undefined) {
                        updateData.faculty_guide_id = faculty_guide_id;
                    }

                    if (degree !== undefined) {
                        updateData.degree = degree;
                    }

                    if (semester_number !== undefined) {
                        updateData.semester_number = semester_number;
                    }

                    await existingProject.update(updateData);
                }
            }
        }

        return {
            success: true,
            project_id: finalProjectId,
        };
    } catch (error) {
        console.error("DAO Error:", error);
        return {
            success: false,
            message: error.message,
        };
    }
};

const fetchAvailableProjectId = async (
    department_name,
    degree,
    semester_number
) => {
    const prefix = await getProjectIdFormat(
        department_name,
        degree,
        semester_number
    );
    if (!prefix) return null;

    const usedProjects = await Project.findAll({
        where: {
            department_name,
            project_id: {
                [Op.not]: null,
            },
        },
        attributes: ["project_id"],
        group: ["project_id"],
        raw: true,
    });

    const usedNumbers = usedProjects
        .map((p) => p.project_id)
        .filter(
            (pid) =>
                pid !== null &&
                pid !== undefined &&
                pid.startsWith(prefix) &&
                /^\d+$/.test(pid.replace(prefix, ""))
        )
        .map((pid) => parseInt(pid.replace(prefix, "")))
        .sort((a, b) => a - b);

    let next = 1;
    const previouslyUnallocated = [];
    for (let i = 0; i < usedNumbers.length; i++) {
        while (next < usedNumbers[i]) {
            previouslyUnallocated.push(String(next).padStart(3, "0"));
            next++;
        }

        if (usedNumbers[i] === next) {
            next++;
        } else if (usedNumbers[i] > next) {
            next = usedNumbers[i] + 1;
        }
    }

    return {
        prefix,
        nextAvailableNumber: String(next).padStart(3, "0"),
        previouslyUnallocated: previouslyUnallocated,
    };
};

// const fetchAvailableProjectid = async (department_name) => {
//     const fetchExisitingProjectId = await Project.findAll({
//         where: {
//             department_name
//         },
//         attributes: ['project_id'],
//         order: [['project_id', 'ASC']],
//         group: ['project_id']
//     });

//     let dbProject_id = [];

//     if (fetchExisitingProjectId.length === 1 || fetchExisitingProjectId.length === 0) {
//         return [' > 001 '];
//     } else {
//         dbProject_id.push(fetchExisitingProjectId.map(project => project.project_id));
//         dbProject_id = dbProject_id.flat();
//         // console.log(dbProject_id);
//         const availableProjectId = [];

//         if (dbProject_id.length - 1 === parseInt(dbProject_id.at(-2).slice(-3))) {
//             availableProjectId.push(`> ${String(dbProject_id.length - 1).padStart(3, '0')}`);
//         } else {
//             let i = 1;
//             for (let j = 0; j < dbProject_id.length - 1; j++) {
//                 console.log(dbProject_id[j] + " " + `PRJ2025CE${String(i).padStart(3, '0')}`);
//                 console.log(!(dbProject_id[j] == `PRJ2025CE${String(i).padStart(3, '0')}`))
//                 if (!(dbProject_id[j] == `PRJ2025CE${String(i).padStart(3, '0')}`)) {
//                     availableProjectId.push(`PRJ2025CE${String(i).padStart(3, '0')}`);
//                     j--;
//                 }
//                 i++;
//             }
//         }

//         return availableProjectId;
//     }
// }

const getProjectIdFormat = async (department_name, degree, semester_number) => {
    const semester = await Semester.findOne({
        where: {
            department_name,
            degree,
            semester_number,
        },
        attributes: ["project_id_format"],
    });
    return semester?.project_id_format || null;
};

const fetchProjectAndStudentsByProjectId = async (
    project_id,
    department_name,
    degree,
    semester_number
) => {
    try {
        let projectFilter = {
            department_name,
        };

        let matchingProjectIds = [];

        if (/^\d{1,3}$/.test(project_id)) {
            const allProjects = await Project.findAll({
                where: projectFilter,
                attributes: ["project_id"],
            });

            matchingProjectIds = allProjects
                .map((p) => p.project_id)
                .filter(
                    (pid) => pid && pid.endsWith(project_id.padStart(3, "0"))
                );

            if (matchingProjectIds.length === 0) {
                return { success: false, message: "Project not found." };
            }

            projectFilter.project_id = matchingProjectIds;
        } else {
            projectFilter.project_id = project_id.toUpperCase();
        }

        const projects = await Project.findAll({
            where: projectFilter,
            attributes: [
                "project_id",
                "project_name",
                "company_name",
                "student_id",
                "faculty_guide_id",
                "project_type",
                "project_title",
                "technology",
                "tools",
                "project_approval_status",
                "status",
            ],
        });

        if (!projects || projects.length === 0) {
            return { success: false, message: "Project not found." };
        }

        const studentIds = projects.map((p) => p.student_id).filter(Boolean);

        const students = await Student.findAll({
            where: {
                id: {
                    [Op.in]: studentIds,
                },
                degree,
                currentsemester: semester_number,
            },
            attributes: [
                "id",
                "first_name",
                "last_name",
                "email",
                "department_name",
                "status",
                "degree",
                "currentsemester",
            ],
        });

        if (students.length === 0) {
            return {
                success: false,
                message: "No students matched the degree and semester filter.",
            };
        }
        const filteredProjects = projects.filter((p) =>
            students.some((s) => s.id === p.student_id)
        );

        return {
            success: true,
            projectEntries: filteredProjects,
            students,
        };
    } catch (error) {
        console.error("Error in fetchProjectAndStudentsByProjectId:", error);
        return {
            success: false,
            message: `Error fetching project details: ${error.message}`,
        };
    }
};

const fetchAllDegreeSemester = async (department_name) => {
    const degreeSemester = await Semester.findAll({
        where: {
            department_name,
        },
        attributes: [
            "degree",
            "semester_number",
            "project_id_format",
            "faculty_id",
        ],
        group: ["degree", "semester_number", "project_id_format", "faculty_id"],
    });

    if (!degreeSemester) {
        return {
            success: false,
            message: "No data found for the given department.",
        };
    }
    return degreeSemester;
};

const insertDegreeSemester = async (degree, semester, department_name) => {
    try {
        const existingDegreeSemester = await Semester.findOne({
            where: {
                degree,
                semester_number: semester,
                department_name,
            },
        });

        if (existingDegreeSemester) {
            return {
                success: false,
                message: "Degree and semester already exist.",
            };
        }

        const degreeSemester = await Semester.create({
            degree,
            semester_number: semester,
            department_name,
        });

        return {
            success: true,
            message: "Degree and semester inserted successfully.",
        };
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

const fetchStudentsForProject = async (
    department_name,
    degree,
    semester_number
) => {
    try {
        const students = await Student.findAll({
            where: {
                department_name,
                degree,
                currentsemester: semester_number,
            },
            attributes: ["id", "first_name", "last_name"],
            order: [["id", "ASC"]],
            raw: true,
        });

        if (!students || students.length === 0) {
            return [];
        }

        const studentIds = students.map((s) => s.id);

        const projects = await Project.findAll({
            where: {
                student_id: {
                    [Op.in]: studentIds,
                },
                department_name,
            },
            attributes: ["student_id", "project_id", "faculty_guide_id"],
            raw: true,
        });

        const projectMap = {};
        const guideIdsSet = new Set();

        projects.forEach((project) => {
            projectMap[project.student_id] = project;
            if (project.faculty_guide_id)
                guideIdsSet.add(project.faculty_guide_id);
        });

        const guideIds = Array.from(guideIdsSet);

        let guideMap = {};
        if (guideIds.length > 0) {
            const guides = await Faculty.findAll({
                where: {
                    id: {
                        [Op.in]: guideIds,
                    },
                },
                attributes: ["id", "faculty_name"],
                raw: true,
            });

            guideMap = guides.reduce((map, guide) => {
                map[guide.id] = guide.faculty_name;
                return map;
            }, {});
        }

        const result = students.map((student) => {
            const project = projectMap[student.id] || {};
            const faculty_id = project.faculty_guide_id || null;
            const guide_name = faculty_id ? guideMap[faculty_id] : null;

            return {
                student_id: student.id,
                studentName: `${student.first_name} ${student.last_name}`,
                project_id: project.project_id || null,
                faculty_guide_id: faculty_id,
                guideName: guide_name,
            };
        });

        return result;
    } catch (error) {
        console.error("Error in fetching all students!", error);
        throw error;
    }
};

const fetchAllGuides = async (department_name, degree, semester_number) => {
    try {
        let guides = await Faculty.findAll({
            where: { department_name },
            attributes: ["id", "faculty_name"],
            raw: true,
        });

        if (!guides || guides.length === 0) {
            return {
                message: false,
                data: "No faculty guides found for this department",
            };
        }

        const students = await Student.findAll({
            where: {
                department_name,
                degree,
                currentsemester: semester_number,
            },
            attributes: ["id"],
            raw: true,
        });

        if (!students || students.length === 0) {
            return {
                message: false,
                data: "No students found for the given degree and semester",
            };
        }
        const guideIds = guides.map((guide) => guide.id);
        const studentIds = students.map((student) => student.id);

        const projectCounts = await Project.findAll({
            where: {
                faculty_guide_id: {
                    [Op.in]: guideIds,
                },
                student_id: {
                    [Op.in]: studentIds,
                },
            },
            attributes: [
                "faculty_guide_id",
                [fn("COUNT", col("project_id")), "project_count"],
            ],
            group: ["faculty_guide_id"],
            raw: true,
        });

        const projectMap = new Map(
            projectCounts.map((p) => [
                p.faculty_guide_id,
                parseInt(p.project_count),
            ])
        );

        const result = guides.map((guide) => ({
            faculty_guide_id: guide.id,
            faculty_name: guide.faculty_name,
            project_count: projectMap.get(guide.id) || 0,
        }));

        result.sort((a, b) => a.project_count - b.project_count);

        return result;
    } catch (error) {
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

// const fetchUnallocatedStudents = async (department_name , degree , semester_number) => {
//     try {
//         const projects = await Project.findAll({
//             where : {
//                 department_name,
//                 project_id : null
//             },
//             attributes : [
//                 'project_id',
//                 'student_id'
//             ],
//             order : [['student_id' , 'ASC']]
//         });

//         const studentIds = projects.map(project => project.student_id);

//         const students = await Student.findAll({
//             where : {
//                 id : {
//                     [Op.in] : studentIds
//                 },
//                 degree,
//                 currentsemester : semester_number
//             },
//             attributes : [
//                 'id',
//                 'first_name',
//                 'last_name'
//             ]
//         })

//         if(!students || students.length === 0){
//             return {
//                 success : false,
//                 message : "No data found for this degree and semester."
//             }
//         }

//         return students;
//     } catch (error) {
//         return{
//             success : false,
//             message: `${error.message.charAt(0).toUpperCase() +
//                 error.message.slice(1)
//                 }: ${error.value}`,
//         }
//     }
// }

// const fetchAllocatedStudents = async (department_name , degree , semester_number) => {
//     try {
//         const students = await Student.findAll({
//             where : {
//                 department_name,
//                 degree,
//                 currentsemester : semester_number
//             },
//             attributes : [
//                 'id',
//                 'first_name',
//                 'last_name'
//             ]
//         });
//         const studentIds = students.map(student => student.id);

//         const projects = await Project.findAll({
//             where : {
//                 student_id : {
//                     [Op.in] : studentIds
//                 },
//                 project_id : {
//                     [Op.ne] : null
//                 }
//             },
//             attributes : [
//                 'project_id',
//                 'student_id',
//                 'faculty_guide_id'
//             ],
//             order : [['student_id' , 'ASC']],
//             raw : true
//         });

//         if(!projects || projects.length === 0){
//             return {
//                 success : false,
//                 message : "No data found for this degree and semester."
//             }
//         }

//         const guideIds = projects.map(project => project.faculty_guide_id);

//         const guides = await Faculty.findAll({
//             where : {
//                 id : {
//                     [Op.in] : guideIds
//                 }
//             },
//             attributes : ['id' , 'faculty_name']
//         });

//         const result = projects.map(project => {
//             const student = students.find(student => student.id === project.student_id);
//             const guide = guides.find(guide => guide.id === project.faculty_guide_id);
//             const studentName = student.first_name + " " + student.last_name;
//             const guideName = guide.faculty_name;
//             return {...project , studentName , guideName}
//         })

//        return result;
//     } catch (error) {
//         return{
//             success : false,
//             message: `${error.message.charAt(0).toUpperCase() +
//                 error.message.slice(1)
//                 }: ${error.value}`,
//         }
//     }
// }

const fetchAllStudentsDetails = async (
    department_name,
    degree,
    semester_number
) => {
    try {
        console.log(department_name, degree, semester_number);
        const details = await sequelize.query(
            `
SELECT
    s.id,
    s.first_name,
    s.middle_name,
    s.last_name,
    s.email,
    s.phone,
    s.linkedin,

    p.project_id,
    p.project_name,
    p.technology,
    p.tools,
    p.project_type,

    f.faculty_name,

    c.flag_company_details,
    c.company_name,
    c.company_address,
    c.company_city,
    c.company_pincode,
    c.joining_date,
    c.company_contact,
    c.external_guide_name,
    c.external_guide_contact,
    c.external_guide_email,
    c."HR_name",
    c."HR_email",
    c.stipend

FROM students s
LEFT JOIN projects p ON p.student_id = s.id
LEFT JOIN faculties f ON f.id = p.faculty_guide_id
LEFT JOIN company c ON c.student_id = s.id
WHERE
    s.department_name = :department_name
    AND s.degree = :degree
    AND s.currentsemester = :semester_number
ORDER BY s.id ASC;
`,
            {
                type: sequelize.QueryTypes.SELECT,
                replacements: {
                    department_name,
                    degree,
                    semester_number,
                },
            }
        );

        if (!details || details.length === 0) {
            return {
                success: false,
                message: "No data found for this degree and semester.",
            };
        }
        return details;
    } catch (error) {
        return {
            success: false,
            message: `${
                error.message.charAt(0).toUpperCase() + error.message.slice(1)
            }: ${error.value}`,
        };
    }
};

module.exports = {
    fetchAllStudentsDetails,
    fetchStudentsBySemester,
    findStudentById,
    insertProjectDetailsExcel,
    insertStudentDetailsExcel,
    insertFacultyDetailsExcel,
    insertWeekDetailsExcel,
    clearFacultyTable,
    clearStudentTable,
    clearReportTable,
    clearProjectTable,
    clearWeekTable,
    fetchAllDepartment,
    fetchAllStudentId,
    fetchAllFacultyId,
    fetchAllProjectid,
    fetchFacultyDetailsByDepartment,
    fetchStudentDetailsBySemester,
    fetchProjectDetailsBySemester,
    fetchWeekDetailsBySemester,
    fetchStudentReport,
    fetchReportsDepartmentWise,
    insertevaluatorDetailsExcel,
    fetchevaluatorDetailsByDepartment,
    fetchFacultyIdnFacultyName,
    fetchAllStudentsMainPage,
    fetchAllEvalutorDetails,
    insertExamDetailsExcel,
    createExam,
    fetchAllExamByDepartment,
    removeExam,
    insertEvalMarksDetails,
    fetchEvaluatoridByDepartment,
    fetchOverallEvaluationReport,
    fetchEvaluationReportByEvaluatorId,
    fetchEvaluatorByExamID,
    fetchEvalutorDetails,
    releaseExamResult,
    unlockEvaluation,
    // lockEvaluation,
    fetchCompanyApprovalRequest,
    updateCompanyApproval,
    projectIdAllocation,
    fetchAvailableProjectId,
    fetchAllDegreeSemester,
    insertDegreeSemester,
    fetchStudentsForProject,
    fetchAllGuides,
    // fetchUnallocatedStudents,
    // fetchAllocatedStudents,
    getProjectIdFormat,
    updateSemesterProjectIdFormat,
    fetchProjectAndStudentsByProjectId,
};
