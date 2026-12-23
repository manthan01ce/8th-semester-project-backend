const { Op, Sequelize, where } = require("sequelize");
const Student = require("../models/Student");
const Project = require("../models/Project");
const Report = require("../models/Report");
const { fetchDep } = require("../models/Studentscoredep");
const {
    STATUS,
    WEEK_STATUS,
    REPORT_STATUS,
    APPROVAL_STATUS,
} = require("../utils/constant");
const sequelize = require("../config/db");
const Exam = require("../models/Exam");
const Projectrequest = require("../models/Projectdetailsrequest");
const Company = require("../models/Company");
const Companydetailrequest = require("../models/Companydetailsrequest");

Project.belongsTo(Student, { foreignKey: "student_id" });
Student.hasMany(Project, { foreignKey: "student_id" });

const checkWeekStatus = (start_date, end_date, submission_status) => {
    const currentDate = new Date();
    const startDate = new Date(start_date);
    let endDate = new Date(end_date);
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

const fetchStudentProjectDetails = async (id) => {
    const reportsQuery = `
    SELECT
        reports.department_name,
        COALESCE(faculties.faculty_name, 'Not Evaluated') as evaluated_by,
        reports.submission_status,
        reports.evaluation_1,
        reports.evaluation_2,
        reports.evaluation_3,
        reports.comments as remarks,
        reports.evaluation_4,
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
    AND 
        reports.semester_number = weeks.semester_number
    LEFT JOIN
        faculties
    ON
        reports.evaluated_by = faculties.id
    WHERE
        reports.student_id = :studentId
    ORDER BY reports.week_no ASC;
    `;

    const [student, project, report] = await Promise.all([
        Student.findOne({
            where: {
                id,
            },
            attributes: [
                "id",
                "first_name",
                "last_name",
                "email",
                "department_name",
            ],
        }),
        Project.findOne({
            where: {
                student_id: id,
                status: STATUS.ACTIVE,
            },
            attributes: [
                "project_id",
                "project_name",
                "company_name",
                "student_id",
                "faculty_guide_id",
                "department_name",
            ],
        }),
        sequelize.query(reportsQuery, {
            replacements: {
                studentId: id,
            },
            type: Sequelize.QueryTypes.SELECT,
        }),
    ]);

    const studentDetails = {
        ...student.dataValues,
        project: !project
            ? null
            : {
                  ...project.dataValues,
              },
        reports: report.map((item) => {
            const week_status = checkWeekStatus(
                item.start_date,
                item.end_date,
                item.submission_status
            );

            return {
                ...item,
                week_status,
            };
        }),
    };

    return studentDetails;
};

const updateReportStatus = async (student_id, week_no, filePath) => {
    await Report.update(
        {
            submission_status: REPORT_STATUS.SUBMITTED,
            report_link: filePath,
        },
        {
            where: {
                student_id,
                week_no,
            },
        }
    );

    const selectQuery = `
    SELECT
        reports.department_name,
        faculties.faculty_name as evaluated_by,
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
        faculties
    ON
        reports.evaluated_by = faculties.id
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

const fetchExamEvaluationReport = async (student_id, department_name) => {
    let model = await fetchDep();
    model = model[department_name];

    const examName = await Exam.findAll({
        where: {
            department_name,
            release: true,
        },
        attributes: ["exam_id", "exam_name"],
    });

    if (!examName || examName.length === 0) {
        return {
            success: false,
            message: "Exam data not found",
        };
    }

    let evaluationData = await model.findAll({
        where: {
            student_id,
            lock: "true",
        },
        order: [["evalcriteria", "ASC"]],
    });

    evaluationData = evaluationData.filter((data) =>
        examName.find((exam) => exam.exam_id === data.exam_id)
    );

    if (!evaluationData) {
        return {
            success: false,
            message: "Evaluation data not found",
        };
    }

    const examEvaluationData = {};

    const dbDataLength = evaluationData.length;
    let total_marks = 0;
    for (let i = 0; i < dbDataLength; i++) {
        if (examEvaluationData[evaluationData[i].exam_id]) {
            total_marks =
                parseInt(
                    examEvaluationData[evaluationData[i].exam_id].total_marks
                ) + parseInt(evaluationData[i].marks);
            examEvaluationData[evaluationData[i].exam_id].marks.push(
                evaluationData[i].marks
            );
            examEvaluationData[evaluationData[i].exam_id].total_marks =
                total_marks;
        } else {
            examEvaluationData[evaluationData[i].exam_id] = {
                exam_name: examName.find(
                    (exam) => exam.exam_id === evaluationData[i].exam_id
                ).exam_name,
                student_id: evaluationData[i].student_id,
                present: evaluationData[i].present,
                marks: [evaluationData[i].marks],
                total_marks: evaluationData[i].marks,
                comment: evaluationData[i].comment,
            };
        }
    }

    return examEvaluationData;
};

const insertStudentDetails = async (inputData) => {
    const stuDetail = await Student.update(
        {
            middle_name: inputData.middle_name,
            personal_email: inputData.personal_email,
            phone: inputData.phone,
            linkedin: inputData.linkedin,
        },
        {
            where: {
                id: inputData.id,
            },
        }
    );

    return stuDetail;
};

const fetchStudentDetails = async (id, department_name) => {
    let pending_fields = 0;
    const dbstudentDetails = await Student.findOne({
        where: {
            id,
            department_name,
        },
        attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "personal_email",
            "linkedin",
            "phone",
            "degree",
            "counsellor_id",
            "currentsemester",
            "department_name",
        ],
    });

    const studentDetails = {};
    studentDetails["department_name"] = dbstudentDetails.department_name;
    studentDetails["personal_details"] = dbstudentDetails.dataValues;
    studentDetails["project_details"] = {};

    const stuProjectID = await Project.findOne({
        where: {
            student_id: id,
            department_name,
        },
        attributes: [
            "project_id",
            "project_title",
            "technology",
            "tools",
            "project_type",
            "project_approval_status",
        ],
    });

    if (stuProjectID.project_id !== null) {
        const studentList = await Project.findAll({
            where: {
                project_id: stuProjectID.project_id,
            },
            attributes: ["student_id"],
        });

        studentDetails["project_details"].project_id = stuProjectID.project_id;
        studentDetails["project_details"].studentList = studentList;
        studentDetails["project_details"].project_approval_status =
            stuProjectID.project_approval_status;
    } else {
        studentDetails["project_details"].project_id = null;
        studentDetails["project_details"].studentList = null;
        studentDetails["project_details"].project_approval_status =
            APPROVAL_STATUS.PENDING;
    }

    if (
        studentDetails["project_details"].project_approval_status ===
        APPROVAL_STATUS.APPROVED
    ) {
        const projectData = await Project.findOne({
            where: {
                student_id: id,
                department_name,
            },
            attributes: ["project_title", "technology", "tools"],
        });
        studentDetails["project_details"].project_title =
            projectData.project_title;
        studentDetails["project_details"].technology = projectData.technology;
        studentDetails["project_details"].tools = projectData.tools;
        studentDetails["project_details"].project_approval_status =
            APPROVAL_STATUS.APPROVED;
    } else if (
        studentDetails["project_details"].project_approval_status ===
        APPROVAL_STATUS.PENDING
    ) {
        studentDetails["project_details"].project_title = null;
        studentDetails["project_details"].technology = null;
        studentDetails["project_details"].tools = null;
        studentDetails["project_details"].project_approval_status =
            APPROVAL_STATUS.PENDING;
    } else if (
        studentDetails["project_details"].project_approval_status ===
            APPROVAL_STATUS.REJECTED ||
        studentDetails["project_details"].project_approval_status ===
            APPROVAL_STATUS.SUBMITTED
    ) {
        // Get all team members for this project
        const teamMembers = await Project.findAll({
            where: {
                project_id: stuProjectID.project_id,
                department_name,
            },
            attributes: ["student_id"],
        });
        let projectData = null;
        for (const member of teamMembers) {
            projectData = await Projectrequest.findOne({
                where: {
                    student_id: member.student_id,
                    department_name,
                },
                attributes: ["project_title", "technology", "tools"],
                order: [["project_update_request_date", "DESC"]],
            });
            if (projectData) break;
        }
        if (projectData) {
            studentDetails["project_details"].project_title =
                projectData.project_title;
            studentDetails["project_details"].technology =
                projectData.technology;
            studentDetails["project_details"].tools = projectData.tools;
            studentDetails["project_details"].project_approval_status =
                studentDetails["project_details"].project_approval_status;
        } else {
            studentDetails["project_details"].project_title = null;
            studentDetails["project_details"].technology = null;
            studentDetails["project_details"].tools = null;
        }
    }

    // else if (studentDetails['project_details'].project_approval_status === APPROVAL_STATUS.REJECTED) {
    //     const projectData = await Projectrequest.findOne({
    //         where: {
    //             student_id: id,
    //             department_name
    //         },
    //         attributes: [
    //             "project_title",
    //             "technology",
    //             "tools",
    //         ],
    //         order: [["project_update_request_date", "DESC"]]
    //     });
    //     studentDetails['project_details'].project_title = projectData.project_title;
    //     studentDetails['project_details'].technology = projectData.technology;
    //     studentDetails['project_details'].tools = projectData.tools;
    //     studentDetails['project_details'].project_approval_status = APPROVAL_STATUS.REJECTED;
    // } else if (studentDetails['project_details'].project_approval_status === APPROVAL_STATUS.SUBMITTED) {
    //     const projectData = await Projectrequest.findOne({
    //         where: {
    //             student_id: id,
    //             department_name
    //         },
    //         attributes: [
    //             "project_title",
    //             "technology",
    //             "tools",
    //         ],
    //         order: [["project_update_request_date", "DESC"]]
    //     });
    //     console.log(id);
    //     studentDetails['project_details'].project_title = projectData.project_title;
    //     studentDetails['project_details'].technology = projectData.technology;
    //     studentDetails['project_details'].tools = projectData.tools;
    //     studentDetails['project_details'].project_approval_status = APPROVAL_STATUS.SUBMITTED;
    // }

    const companyData = await Companydetailrequest.findOne({
        where: {
            student_id: id,
            department_name,
        },
        attributes: [
            "company_name",
            "company_address",
            "company_city",
            "company_pincode",
            "company_contact",
            "joining_date",
            "external_guide_name",
            "external_guide_contact",
            "external_guide_email",
            "HR_name",
            "HR_email",
            "HR_contact",
            "contacted_person_name",
            "contacted_person_contact",
            "contacted_person_email",
            "flag_company_details",
            "stipend",
        ],
        order: [["id", "DESC"]],
    });

    studentDetails["company_details"] = {};

    const prevCompanyName = await Project.findOne({
        where: {
            student_id: id,
            department_name,
        },
        attributes: ["company_name"],
    });

    // console.log(prevCompanyName.company_name);

    const companyDataFromCompany = await Company.findOne({
        where: {
            student_id: id,
            department_name,
        },
        attributes: [
            "company_name",
            "company_address",
            "company_city",
            "company_pincode",
            "company_contact",
            "joining_date",
            "external_guide_name",
            "external_guide_contact",
            "external_guide_email",
            "HR_name",
            "HR_email",
            "HR_contact",
            "contacted_person_name",
            "contacted_person_contact",
            "contacted_person_email",
            "flag_company_details",
            "stipend",
            "comment",
        ],
    });

    if (companyData == null) {
        studentDetails["company_details"].company_name =
            prevCompanyName.company_name;
        studentDetails["company_details"].company_address = null;
        studentDetails["company_details"].company_city = null;
        studentDetails["company_details"].company_pincode = null;
        studentDetails["company_details"].company_contact = null;
        studentDetails["company_details"].joining_date = null;
        studentDetails["company_details"].external_guide_name = null;
        studentDetails["company_details"].external_guide_contact = null;
        studentDetails["company_details"].external_guide_email = null;
        studentDetails["company_details"].HR_name = null;
        studentDetails["company_details"].HR_email = null;
        studentDetails["company_details"].HR_contact = null;
        studentDetails["company_details"].contacted_person_name = null;
        studentDetails["company_details"].contacted_person_contact = null;
        studentDetails["company_details"].contacted_person_email = null;
        studentDetails["company_details"].flag_company_details =
            APPROVAL_STATUS.PENDING;
        studentDetails["company_details"].stipend = null;
    } else if (companyData.flag_company_details === APPROVAL_STATUS.APPROVED) {
        studentDetails["company_details"] = companyDataFromCompany;
    } else if (companyData.flag_company_details === APPROVAL_STATUS.PENDING) {
        studentDetails["company_details"].company_name = null;
        studentDetails["company_details"].company_address = null;
        studentDetails["company_details"].company_city = null;
        studentDetails["company_details"].company_pincode = null;
        studentDetails["company_details"].company_contact = null;
        studentDetails["company_details"].joining_date = null;
        studentDetails["company_details"].external_guide_name = null;
        studentDetails["company_details"].external_guide_contact = null;
        studentDetails["company_details"].external_guide_email = null;
        studentDetails["company_details"].HR_name = null;
        studentDetails["company_details"].HR_email = null;
        studentDetails["company_details"].HR_contact = null;
        studentDetails["company_details"].contacted_person_name = null;
        studentDetails["company_details"].contacted_person_contact = null;
        studentDetails["company_details"].contacted_person_email = null;
        studentDetails["company_details"].flag_company_details =
            APPROVAL_STATUS.PENDING;
        studentDetails["company_details"].stipend = null;
    } else if (companyData.flag_company_details === APPROVAL_STATUS.REJECTED) {
        // console.log("hy");
        if (companyDataFromCompany) {
            studentDetails["company_details"] = companyDataFromCompany;
        } else {
            const reqdbCompanyData = await Companydetailrequest.findOne({
                where: {
                    student_id: id,
                    department_name,
                },
                attributes: [
                    "company_name",
                    "company_address",
                    "company_city",
                    "company_pincode",
                    "company_contact",
                    "joining_date",
                    "external_guide_name",
                    "external_guide_contact",
                    "external_guide_email",
                    "HR_name",
                    "HR_email",
                    "HR_contact",
                    "contacted_person_name",
                    "contacted_person_contact",
                    "contacted_person_email",
                    "stipend",
                    "comment",
                ],
                order: [["id", "DESC"]],
            });
            studentDetails["company_details"] = reqdbCompanyData;
            studentDetails["company_details"].flag_company_details =
                APPROVAL_STATUS.REJECTED;
        }
    } else {
        studentDetails["company_details"] = companyData;
    }

    //count number of pending fields in which student did not fill the data
    for (const key in studentDetails) {
        for (const key2 in studentDetails[key]) {
            if (key2 == "project_id") continue;
            else if (key2 == "studentList") continue;
            if (!studentDetails[key][key2]) {
                pending_fields++;
            }
        }
    }

    studentDetails.pending_fields = pending_fields;
    studentDetails.project_id = stuProjectID.project_id;

    
    const reports = await Report.findAll({
        where: { student_id: id, department_name },
        attributes: ["week_no", "submission_status", "report_link"],
        order: [["week_no", "ASC"]],
    });

    studentDetails["reports"] = reports.map((r) => r.dataValues);


    return studentDetails;
};

const insertStudentProjectDetails = async (inputData) => {
    const t = await sequelize.transaction();
    try {
        if (inputData == null) {
            return {
                success: false,
                message: "No data found",
            };
        }

        const prevRequest = await Projectrequest.findOne({
            where: {
                student_id: inputData.id,
                degree: inputData.degree,
                semester_number: inputData.currentsemester,
            },
            order: [["id", "DESC"]],
        });

        const fetchProjectID = await Project.findOne({
            where: {
                student_id: inputData.id,
                degree: inputData.degree,
                semester_number: inputData.currentsemester,
            },
            attributes: ["project_id", "project_approval_status"],
        });

        const project_id = fetchProjectID.project_id;

        if (
            prevRequest &&
            prevRequest.flag_project_detail === APPROVAL_STATUS.SUBMITTED
        ) {
            const updateRequest = await Projectrequest.update(
                {
                    project_title: inputData.project_title,
                    technology: inputData.technology,
                    tools: inputData.tools,
                    project_type: inputData.project_type,
                    project_update_request_date: new Date().toDateString(),
                    flag_project_detail: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                },
                {
                    where: {
                        student_id: inputData.id,
                        degree: inputData.degree,
                        semester_number: inputData.currentsemester,
                    },
                },
                { transaction: t }
            );

            const updateStatusInProject = await Project.update(
                {
                    project_approval_status: APPROVAL_STATUS.SUBMITTED,
                },
                {
                    where: {
                        project_id: project_id,
                        degree: inputData.degree,
                        semester_number: inputData.currentsemester,
                    },
                },
                { transaction: t }
            );

            await t.commit();
            return {
                success: true,
                message:
                    "Request updated successfully. Contact your faculty guide for approval.",
            };
        } else if (
            (prevRequest &&
                prevRequest.flag_project_detail === APPROVAL_STATUS.APPROVED) ||
            (prevRequest &&
                prevRequest.flag_project_detail === APPROVAL_STATUS.REJECTED)
        ) {
            const newRequest = await Projectrequest.create(
                {
                    student_id: inputData.id,
                    project_title: inputData.project_title,
                    technology: inputData.technology,
                    tools: inputData.tools,
                    project_type: inputData.project_type,
                    project_update_request_date: new Date().toDateString(),
                    flag_project_detail: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                    degree: inputData.degree,
                    semester_number: inputData.currentsemester,
                },
                { transaction: t }
            );
            const updateStatusInProject = await Project.update(
                {
                    project_approval_status: APPROVAL_STATUS.SUBMITTED,
                },
                {
                    where: {
                        project_id: project_id,
                        degree: inputData.degree,
                        semester_number: inputData.currentsemester,
                    },
                },
                { transaction: t }
            );
            await t.commit();
            return {
                success: true,
                message:
                    "Request submitted successfully. Contact your faculty guide for approval.",
            };
        } else if (!prevRequest) {
            const newRequest = await Projectrequest.create(
                {
                    student_id: inputData.id,
                    project_title: inputData.project_title,
                    technology: inputData.technology,
                    tools: inputData.tools,
                    project_type: inputData.project_type,
                    project_update_request_date: new Date().toDateString(),
                    flag_project_detail: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                    degree: inputData.degree,
                    semester_number: inputData.currentsemester,
                },
                { transaction: t }
            );

            const updateStatusInProject = await Project.update(
                {
                    project_approval_status: APPROVAL_STATUS.SUBMITTED,
                },
                {
                    where: {
                        project_id: project_id,
                        degree: inputData.degree,
                        semester_number: inputData.currentsemester,
                    },
                },
                { transaction: t }
            );
            // const createStatusInProject = await Project.create({
            //     student_id: inputData.id,
            //     project_name: inputData.project_title,
            //     department_name: inputData.department_name,
            //     status: STATUS.ACTIVE,
            //     project_approval_status: APPROVAL_STATUS.SUBMITTED
            // },
            //     { transaction: t }
            // );
            await t.commit();
            return {
                success: true,
                message:
                    "Request submitted successfully. Contact your faculty guide for approval.",
            };
        }
    } catch (error) {
        console.log(error);
        await t.rollback();
        return {
            success: false,
            message: "Error in submitting request",
        };
    }
};

const requestNewCompany = async (inputData) => {
    try {
        const company_id =
            inputData.department_name.toUpperCase() + "_" + inputData.id;
        const t = await sequelize.transaction();

        const prevRequest = await Companydetailrequest.findOne({
            where: {
                student_id: inputData.id,
            },
            order: [["id", "DESC"]],
        });

        if (
            prevRequest &&
            prevRequest.flag_company_details === APPROVAL_STATUS.SUBMITTED
        ) {
            const updateRequest = await Companydetailrequest.update(
                {
                    company_name: inputData.company_name,
                    company_website: inputData.company_website,
                    company_address: inputData.company_address,
                    company_city: inputData.company_city,
                    company_pincode: inputData.company_pincode,
                    company_contact: inputData.company_contact,
                    joining_date: inputData.joining_date,
                    number_of_employees: inputData.number_of_employees,
                    no_of_branch_and_location:
                        inputData.no_of_branch_and_location,
                    head_office_address: inputData.head_office_address,
                    contacted_person_name: inputData.contacted_person_name,
                    contacted_person_contact:
                        inputData.contacted_person_contact,
                    contacted_person_email: inputData.contacted_person_email,
                    HR_name: inputData.HR_name,
                    HR_email: inputData.HR_email,
                    HR_contact: inputData.HR_contact,
                    client_of_company: inputData.client_of_company,
                    how_you_get: inputData.how_you_get,
                    reason_to_join: inputData.reason_to_join,
                    external_guide_name: inputData.external_guide_name,
                    external_guide_contact: inputData.external_guide_contact,
                    external_guide_email: inputData.external_guide_email,
                    stipend: inputData.stipend,
                    company_update_request_date: new Date().toDateString(),
                    flag_company_details: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                    technology: inputData.technology,
                    current_company_project: inputData.current_company_project,
                },
                {
                    where: {
                        id: prevRequest.id,
                    },
                },
                { transaction: t }
            );

            await t.commit();
            return {
                success: true,
                message: "Request updated successfully.",
            };
        } else if (
            (prevRequest &&
                prevRequest.flag_company_details ===
                    APPROVAL_STATUS.APPROVED) ||
            (prevRequest &&
                prevRequest.flag_company_details === APPROVAL_STATUS.REJECTED)
        ) {
            const newRequest = await Companydetailrequest.create(
                {
                    student_id: inputData.id,
                    company_name: inputData.company_name,
                    company_website: inputData.company_website,
                    company_address: inputData.company_address,
                    company_city: inputData.company_city,
                    company_pincode: inputData.company_pincode,
                    company_contact: inputData.company_contact,
                    joining_date: inputData.joining_date,
                    number_of_employees: inputData.number_of_employees,
                    no_of_branch_and_location:
                        inputData.no_of_branch_and_location,
                    head_office_address: inputData.head_office_address,
                    contacted_person_name: inputData.contacted_person_name,
                    contacted_person_contact:
                        inputData.contacted_person_contact,
                    contacted_person_email: inputData.contacted_person_email,
                    HR_name: inputData.HR_name,
                    HR_email: inputData.HR_email,
                    HR_contact: inputData.HR_contact,
                    client_of_company: inputData.client_of_company,
                    how_you_get: inputData.how_you_get,
                    reason_to_join: inputData.reason_to_join,
                    external_guide_name: inputData.external_guide_name,
                    external_guide_contact: inputData.external_guide_contact,
                    external_guide_email: inputData.external_guide_email,
                    stipend: inputData.stipend,
                    company_update_request_date: new Date().toDateString(),
                    flag_company_details: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                    technology: inputData.technology,
                    current_company_project: inputData.current_company_project,
                },
                { transaction: t }
            );

            //update company table with flag_company_detail = submitted
            // const updateCompany = await Company.update(
            //     {
            //         flag_company_details: APPROVAL_STATUS.SUBMITTED,
            //     },
            //     {
            //         where: {
            //             student_id: inputData.id,
            //         },
            //     },
            //     { transaction: t }
            // );

            await t.commit();
            return {
                success: true,
                message: "Request submitted successfully.",
            };
        } else if (!prevRequest) {
            const newRequest = await Companydetailrequest.create(
                {
                    student_id: inputData.id,
                    company_name: inputData.company_name,
                    company_website: inputData.company_website,
                    company_address: inputData.company_address,
                    company_city: inputData.company_city,
                    company_pincode: inputData.company_pincode,
                    company_contact: inputData.company_contact,
                    joining_date: inputData.joining_date,
                    number_of_employees: inputData.number_of_employees,
                    no_of_branch_and_location:
                        inputData.no_of_branch_and_location,
                    head_office_address: inputData.head_office_address,
                    contacted_person_name: inputData.contacted_person_name,
                    contacted_person_contact:
                        inputData.contacted_person_contact,
                    contacted_person_email: inputData.contacted_person_email,
                    HR_name: inputData.HR_name,
                    HR_email: inputData.HR_email,
                    HR_contact: inputData.HR_contact,
                    client_of_company: inputData.client_of_company,
                    how_you_get: inputData.how_you_get,
                    reason_to_join: inputData.reason_to_join,
                    external_guide_name: inputData.external_guide_name,
                    external_guide_contact: inputData.external_guide_contact,
                    external_guide_email: inputData.external_guide_email,
                    stipend: inputData.stipend,
                    company_update_request_date: new Date().toDateString(),
                    flag_company_details: APPROVAL_STATUS.SUBMITTED,
                    department_name: inputData.department_name,
                    technology: inputData.technology,
                    current_company_project: inputData.current_company_project,
                },
                { transaction: t }
            );

            await t.commit();
            return {
                success: true,
                message: "Request submitted successfully.",
            };
        }
    } catch (error) {
        t.rollback();
        console.log(error);
        return {
            success: false,
            message:
                "Error in submitting request. Please try again after some time.",
        };
    }
};

const updateCompanyDetails = async (inputData) => {
    try {
        const companyData = await Company.findOne({
            where: {
                student_id: inputData.id,
            },
        });
        if (!companyData) {
            const comReqTable = await Companydetailrequest.findOne({
                where: {
                    student_id: inputData.id,
                },
                order: [["company_update_request_date", "DESC"]],
                attributes: ["flag_company_details"],
            });
            if (
                comReqTable &&
                comReqTable.flag_company_details === APPROVAL_STATUS.SUBMITTED
            ) {
                return {
                    success: false,
                    message:
                        "You have already submitted the request for company details. Please wait for approval.",
                };
            } else {
                return {
                    success: false,
                    message:
                        "First fill a new company request form, get an approval from Admin and then you can update the company details.",
                };
            }
        } else if (
            companyData.flag_company_details === APPROVAL_STATUS.SUBMITTED
        ) {
            return {
                success: false,
                message:
                    "You have already submitted the request for company details. Please wait for approval.",
            };
        } else if (
            companyData.flag_company_details === APPROVAL_STATUS.REJECTED
        ) {
            return {
                success: false,
                message:
                    "Your previous request for company details has been rejected. Please create a new request.",
            };
        } else {
            const t = await sequelize.transaction();
            const dbUpdateCompany = await Company.update(
                {
                    company_address: inputData.company_address,
                    company_city: inputData.company_city,
                    company_pincode: inputData.company_pincode,
                    company_contact: inputData.company_contact,
                    joining_date: inputData.joining_date,
                    external_guide_name: inputData.external_guide_name,
                    external_guide_contact: inputData.external_guide_contact,
                    external_guide_email: inputData.external_guide_email,
                    HR_name: inputData.HR_name,
                    HR_email: inputData.HR_email,
                    HR_contact: inputData.HR_contact,
                    stipend: inputData.stipend,
                    technology: inputData.technology,
                    current_company_project: inputData.current_company_project,
                },
                {
                    where: {
                        student_id: inputData.id,
                    },
                },
                { transaction: t }
            );

            await t.commit();
            return {
                success: true,
                message: "Company details updated successfully.",
            };
        }
    } catch (error) {
        console.log(error);
        return {
            success: false,
            message:
                "Error in updating company details. Please try again after some time.",
        };
    }
};

module.exports = {
    fetchStudentProjectDetails,
    updateReportStatus,
    fetchExamEvaluationReport,
    insertStudentDetails,
    fetchStudentDetails,
    insertStudentProjectDetails,
    requestNewCompany,
    updateCompanyDetails,
};
