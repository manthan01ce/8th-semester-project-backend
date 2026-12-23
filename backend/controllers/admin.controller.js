require("dotenv").config();
const path = require("path");
const fs = require("fs");
const ExcelJS = require('exceljs');
const JSZip = require("jszip");
const Report = require("../models/Report");
const { Op } = require("sequelize");
const {
    fetchStudentsBySemester,
    findStudentById,
    insertProjectDetailsExcel,
    insertStudentDetailsExcel,
    insertFacultyDetailsExcel,
    insertWeekDetailsExcel,
    fetchAllDepartment,
    fetchAllStudentId,
    fetchAllProjectid,
    clearFacultyTable,
    clearStudentTable,
    clearProjectTable,
    clearReportTable,
    clearWeekTable,
    fetchFacultyDetailsByDepartment,
    fetchStudentDetailsBySemester,
    fetchProjectDetailsBySemester,
    fetchWeekDetailsBySemester,
    fetchStudentReport,
    fetchReportsDepartmentWise,
    insertevaluatorDetailsExcel,
    // clearEvaluatorTable,
    fetchevaluatorDetailsByDepartment,
    fetchFacultyIdnFacultyName,
    fetchAllStudentsMainPage,
    createExam,
    removeExam,
    insertExamDetailsExcel,
    insertEvalMarksDetails,
    fetchEvaluatoridByDepartment,
    fetchAllEvalutorDetails,
    fetchAllExamByDepartment,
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
    fetchUnallocatedStudents,
    fetchAllocatedStudents,
    updateSemesterProjectIdFormat,
    fetchProjectAndStudentsByProjectId,
    getProjectIdFormat,
    fetchAllStudentsDetails
} = require("../dao/admin.dao");
const convertExcelToJson = require("../helper/excelToJson");
const convertJsonToExcel = require("../helper/jsonToExcel");
const { overallReportExcel, evaluationReportByExamIDExcel } = require("../helper/overallReportExcel");
const { evaluationReportByEvaluatorIDPDF } = require("../helper/overallReportPDF");
const { REPORT_STATUS, WEEK_STATUS, APPROVAL_STATUS } = require("../utils/constant");
const sequelize = require("../config/db");
const { hashPassword } = require("../helper/passwordHasher");
const fetchTablesAndGenerateSQL = require('../helper/dbSQLBackup');
const uploadToDrive = require('../helper/driveUploader');
const Company_request_table = require("../models/Companydetailsrequest");

exports.fetchAllStudents = async (req, res) => {
    try {
        const {semester_number, degree} = req.query;
        if(!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        
        const students = await fetchStudentsBySemester(req.department_name ,semester_number , degree);
        return res.status(200).json(students);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.findStudentById = async (req, res) => {
    try {
        const id = req.params.id.toUpperCase();
        const student = await findStudentById(id);

        let doneCount = 0,
            pendingCount = 0,
            notSubmittedCount = 0;

        const reports = student.reports;

        if (!student) {
            return res.status(200).json({
                success: false,
                message: "Student Details not found.",
            });
        }

        reports.forEach((report) => {
            // It is based on Colour code of the week status that you can refer.
            // If Missed = red, notSubmittedCount 
            // If it is in resubmission, pending to update and left to evalute then it is = Yellow, Light_Grey, Dark_grey => pendingCount
            // If it is submitted and evaluated then is is green => doneCount++
            if (report.week_status === WEEK_STATUS.RED)
                notSubmittedCount++;
            else if (
                report.week_status === WEEK_STATUS.DARK_GREY ||
                report.week_status === WEEK_STATUS.LIGHT_GREY ||
                report.week_status === WEEK_STATUS.YELLOW
            )
                pendingCount++;
            else if (report.week_status === WEEK_STATUS.GREEN)
                doneCount++;
        });

        student.doneCount = doneCount;
        student.pendingCount = pendingCount;
        student.notSubmittedCount = notSubmittedCount;

        return res.status(200).json({
            success: true,
            message: "Student Details Fetched Successfully.",
            data: student,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.insertFacultyDetailsExcel = async (req, res) => {
    let errorOccured = false;
    try {
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }


        //if column's name are not valid then it will throw error
        const workbook = new ExcelJS.Workbook();


        await workbook.xlsx.load(req.file.buffer);

        const sheet = workbook.getWorksheet(1);
        const jsonData = [];

        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            //fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    // const header = headerCell.result.toString().trim();
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "id",
                    "faculty_name",
                    "email",
                    "password",
                    "department_name",
                ];
                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }

        const facultyDetails = await convertExcelToJson(req.file.buffer);

        let departments = await fetchAllDepartment();

        departments = departments.map((department) => {
            return department.name;
        });

        let nonExistingDepartments = [];

        facultyDetails.forEach((faculty) => {
            if (!departments.includes(faculty.department_name)) {
                nonExistingDepartments.push(faculty.department_name);
            }
        });

        if (nonExistingDepartments.length > 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message:
                    "Please check the department_name. Some of them doesn't exist in database.",
                data: {
                    nonExistingDepartments,
                },
            });
        }

        const updatedFacultyDetailsPromises = facultyDetails.map(
            async (faculty) => {
                const tempPassword = faculty.password.toString();
                faculty.password = await hashPassword(tempPassword);
                return faculty;
            }
        );

        const updatedFacultyDetails = await Promise.all(
            updatedFacultyDetailsPromises
        );

        const filteredFacultyDetails = updatedFacultyDetails.filter(
            (faculty) => {
                return faculty.department_name === req.department_name;
            }
        );

        const faculty = await insertFacultyDetailsExcel(filteredFacultyDetails);

        if (!faculty.success && faculty.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: faculty.message,

            });
        }

        return res.status(200).json({
            success: faculty.length === 0 ? false : true,
            statusCode: faculty.length === 0 ? 400 : 200,
            count: faculty.length,
            message:
                faculty.length === 0
                    ? `No Faculty data found for department ${req.department_name.toUpperCase()}`
                    : `Total ${faculty.length} Faculty details inserted successfully.`,

        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.insertStudentDetailsExcel = async (req, res) => {

    let errorOccured = false;
    const {semester_number , degree} = req.query;
    try {
        if(!semester_number || !degree) {  
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            }); 
        }
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }
        const workbook = new ExcelJS.Workbook();


        await workbook.xlsx.load(req.file.buffer);

        const sheet = workbook.getWorksheet(1);


        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            //fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    // const header = headerCell.result.toString().trim();
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "id",
                    "first_name",
                    "last_name",
                    "email",
                    "password",
                    "department_name",
                ];
                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }
        const studentDetails = await convertExcelToJson(req.file.buffer);

        let departments = await fetchAllDepartment();

        departments = departments.map((department) => {
            return department.name;
        });

        let nonExistingDepartments = [];

        studentDetails.forEach((student) => {
            if (!departments.includes(student.department_name)) {
                nonExistingDepartments.push(student.department_name);
            }
        });

        if (nonExistingDepartments.length > 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message:
                    "Please check the department_name. Some of them doesn't exist in database.",
                data: {
                    nonExistingDepartments,
                },
            });
        }

        const updatedStudentDetailsPromises = studentDetails.map(
            async (student) => {
                student.id = student.id.toString().toUpperCase();
                student.department_name = student.department_name
                    .toString()
                    .toLowerCase();
                const tempPassword = student.password.toString();
                student.password = await hashPassword(tempPassword);
                student.currentsemester = semester_number;
                student.degree = degree;
                return student;
            }
        );

        const updatedStudentDetails = await Promise.all(
            updatedStudentDetailsPromises
        );

        updatedStudentDetails.forEach((student) => {
            if (
                student.email !== student.id + "@charusat.edu.in" ||
                student.email === null
            ) {
                student.email = student.id + "@charusat.edu.in";
            }
        });

        const filteredStudentDetails = updatedStudentDetails.filter(
            (student) => {
                return (
                    student.department_name === req.department_name &&
                    student.currentsemester === semester_number &&
                    student.degree === degree
                );
            }
        );

        const student = await insertStudentDetailsExcel(filteredStudentDetails);

        if (!student.success && student.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: student.message,
            });
        }

        //create bulk student report for each student for each week no
        //if student id is present in report table then skip that student

        const studentIds = student.map((student) => {
            return {
                student_id: student.id,
                department: student.department_name,
                semester_number: student.currentsemester,
                degree: student.degree
            };
        });
    
        //create a new student id array which is not present in report table
        let newStudentIds = [];
        const existingReports = await Report.findAll({
            attributes: ["student_id"],
            where: {
                student_id: {
                    [Op.in]: studentIds.map((item) => item.student_id),
                },
            }
        });
        studentIds.forEach((student) => {
            if (
                !existingReports.some(
                    (report) => report.student_id === student.student_id
                )
            ) {
                newStudentIds.push(student);
            }
        });

        if (newStudentIds.length != 0) {
            //create object for bulk insert
            let bulkInsert = [];
            for (let i = 0; i < newStudentIds.length; i++) {
                for (let j = 1; j <= 15; j++) {
                    bulkInsert.push({
                        student_id: newStudentIds[i].student_id,
                        week_no: j,
                        department: newStudentIds[i].department,
                        semester_number: newStudentIds[i].semester_number,
                        degree: newStudentIds[i].degree
                    });
                    // console.log(bulkInsert);
                }
            }
            await sequelize.query(
                `insert into reports (student_id, week_no, department_name , semester_number , degree) values ${bulkInsert
                    .map(
                        (item) =>
                            `('${item.student_id}', '${item.week_no}', '${item.department}' , '${item.semester_number}', '${item.degree}')`
                    )
                    .join(",")}`
            );
        }
        //create object for bulk insert

        return res.status(200).json({
            success: student.length === 0 ? false : true,
            statusCode: student.length === 0 ? 400 : 200,
            count: student.length,
            message:
                student.length === 0
                    ? `No Student data found for department ${req.department_name.toUpperCase()}`
                    : `Total ${student.length} Student details inserted successfully.`,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.insertProjectDetailsExcel = async (req, res) => {
    let errorOccured = false;
    const {semester_number, degree} = req.query;
    if(!semester_number || !degree) {  
        return res.status(200).json({
            success: false,
            statusCode: 400,
            message: "Please provide semester_number and degree.",
        }); 
    }
    try {
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }
        const workbook = new ExcelJS.Workbook();


        await workbook.xlsx.load(req.file.buffer);

        const sheet = workbook.getWorksheet(1);
        const jsonData = [];

        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            //fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    // const header = headerCell.result.toString().trim();
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "project_id",
                    "project_name",
                    "company_name",
                    "student_id",
                    "faculty_guide_name",
                    "department_name",
                ];
                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }
        const projectDetails = await convertExcelToJson(req.file.buffer);

        projectDetails.forEach((project) => {
            project.semester_number = semester_number,
            project.degree = degree;
        });

        let students = await fetchAllStudentId();
        let departments = await fetchAllDepartment();
        let faculties = await fetchFacultyIdnFacultyName();

        faculties = faculties.map((faculty) => {
            return {
                facultyId: faculty.id,
                facultyName: faculty.faculty_name,
            }
        });

        // Create a map of faculty name and faculty id
        let facultyMap = new Map();
        faculties.forEach((faculty) => {
            facultyMap.set(faculty.facultyName, faculty.facultyId);
        });

        for (const project of projectDetails) {
            if (project.faculty_guide_name != null) {
                if ((facultyId = facultyMap.get(project.faculty_guide_name)) != undefined)
                    project.faculty_guide_id = facultyId;
                else
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: `Faculty not found ${project.faculty_guide_name}. \n Please verify the name in faculty table and project xlsx.`,
                    });
            }
        }

        students = students.map((student) => {
            return student.id;
        });

        departments = departments.map((department) => {
            return department.name;
        });

        let nonExistingStudents = [];
        let nonExistingDepartments = [];

        for (const project of projectDetails) {
            project.student_id = project.student_id == null ? null : project.student_id.toUpperCase();
            project.project_id = project.project_id == null ? null : project.project_id.toUpperCase();
            project.department_name = project.department_name == null ? null : project.department_name.toLowerCase();

            if (!students.includes(project.student_id) && project.student_id != null) {
                nonExistingStudents.push(project.student_id);
            }

            if (!departments.includes(project.department_name) && project.department_name != null) {
                nonExistingDepartments.push(project.department_name);
            }
        }

        if (
            nonExistingStudents.length > 0 ||
            nonExistingDepartments.length > 0
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message:
                    "Please check the student_id. Some of them doesn't exist in database.",
                data: {
                    nonExistingStudents,
                    nonExistingDepartments,
                },
            });
        }

        const filteredProjectDetails = projectDetails.filter((project) => {
            return (
                project.department_name === req.department_name &&
                project.semester_number === semester_number &&
                project.degree === degree
            );
        });

        const project = await insertProjectDetailsExcel(filteredProjectDetails);

        if (!project.success && project.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: project.message,
                data: project.data,
            });
        }

        return res.status(200).json({
            success: project.length === 0 ? false : true,
            statusCode: project.length === 0 ? 400 : 200,
            count: project.length,
            message:
                project.length === 0
                    ? `No Project data found for department ${req.department_name.toUpperCase()}`
                    : `Total ${project.length} Project details inserted successfully.`
        });
    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.insertWeekDetailsExcel = async (req, res) => {
    let errorOccured = false;
    const { semester_number, degree } = req.query;
    try {
        const department_name = req.department_name;
        if (!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }
        const workbook = new ExcelJS.Workbook();


        await workbook.xlsx.load(req.file.buffer);

        const sheet = workbook.getWorksheet(1);


        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            //fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    // const header = headerCell.result.toString().trim();
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "week_no",
                    "start_date",
                    "end_date",
                    "department_name",
                ];
                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }
        const weekDetails = await convertExcelToJson(req.file.buffer);

        weekDetails.forEach((week) => {
            week.semester_number = semester_number,
            week.degree = degree;
        })

        let departments = await fetchAllDepartment();

        departments = departments.map((department) => {
            return department.name;
        });

        let nonExistingDepartments = [];

        weekDetails.forEach((week) => {
            if (!departments.includes(week.department_name)) {
                nonExistingDepartments.push(week.department_name);
            }
        });

        if (nonExistingDepartments.length > 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message:
                    "Please check the department_name. Some of them doesn't exist in database.",
                data: {
                    nonExistingDepartments,
                },
            });
        }

        const filteredWeekDetails = weekDetails.filter((week) => {
            return (
                week.department_name === department_name &&
                week.semester_number === semester_number &&
                week.degree === degree
            );
        });

        const week = await insertWeekDetailsExcel(filteredWeekDetails);

        if (!week.success && week.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: week.message,

            });
        }
        console.log('final')
        return res.status(200).json({
            success: week.length === 0 ? false : true,
            statusCode: week.length === 0 ? 400 : 200,
            message:
                week.length === 0
                    ? `No Week data found for department ${department_name.toUpperCase()}`
                    : "Week details inserted successfully.",
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.insertEvaluatorDetailsExcel = async (req, res) => {
    try {
        const { exam_id } = req.body;
        const department_name = req.department_name.toLowerCase();
        const {semester_number , degree} = req.query
        if(!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode : 400,
                message: "Please provide semester_number and degree.",
            });
        }

        let errorOccured = false;
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }
        const workbook = new ExcelJS.Workbook();

        await workbook.xlsx.load(req.file.buffer);

        const sheet = workbook.getWorksheet(1);

        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            // Fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    // const header = headerCell.result.toString().trim();
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "evaluator_id",
                    "evaluator_name",
                    "evaluator_email",
                    "evaluator_password",
                ];

                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }

        const evaluatorDetails = await convertExcelToJson(req.file.buffer);

        let db_evalDetails = await fetchAllEvalutorDetails();
        let db_examDetails = await fetchAllExamByDepartment(department_name , degree ,semester_number);

        const evaluatorMap = new Map();
        db_evalDetails.forEach((evaluator) => {
            evaluatorMap.set(
                evaluator.evaluator_id,
                db_examDetails.find(exam => exam.exam_id === evaluator.exam_id)
            )
        });

        for (let evaluator of evaluatorDetails) {
            if (!evaluatorMap.has(evaluator.evaluator_id)) {
                continue;
            } else if (evaluatorMap.has(evaluator.evaluator_id) && evaluatorMap.get(evaluator.evaluator_id).exam_id === exam_id) {
                continue;
            } else if (evaluatorMap.has(evaluator.evaluator_id) && evaluatorMap.get(evaluator.evaluator_id).exam_id !== exam_id) {
                evaluatorDetails.remove(evaluator);
                return res.status(200).json({
                    success: false,
                    statusCode: 400,
                    message: `Evaluator ${evaluator.evaluator_id} already exists for exam ${evaluatorMap.get(evaluator.evaluator_id).exam_name}.`,
                });
            } else {
                return res.status(200).json({
                    success: false,
                    statusCodes: 400,
                    message: "Please enter a valid data in xlsx."
                })
            }
        }

        const updatedevaluatorDetailsPromises = evaluatorDetails.map(
            async (evaluator) => {
                evaluator.evaluator_id = evaluator.evaluator_id.toUpperCase();
                evaluator.department_name = department_name;
                evaluator.exam_id = exam_id;
                const tempPassword = evaluator.evaluator_password.toString();
                evaluator.evaluator_password = await hashPassword(tempPassword);
                return evaluator;
            }
        );

        const updatedevaluatorDetails = await Promise.all(
            updatedevaluatorDetailsPromises
        );

        const evaluator = await insertevaluatorDetailsExcel(updatedevaluatorDetails);

        if (!evaluator.success && evaluator.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: evaluator.message,
            });
        }

        return res.status(200).json({
            success: evaluator.length === 0 ? false : true,
            statusCode: evaluator.length === 0 ? 400 : 200,
            count: evaluator.length,
            message:
                evaluator.length === 0
                    ? `No evaluator data found for department ${req.department_name.toUpperCase()}`
                    : `Total ${evaluator.length} evaluator details inserted successfully.`,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.downloadEvaluatorDataExcel = async (req, res) => {
    try {
        const department_name = req.department_name;
        const evaluatorDetails = await fetchevaluatorDetailsByDepartment(department_name);

        const evaluatorDetailsJson = JSON.parse(JSON.stringify(evaluatorDetails));

        if (evaluatorDetailsJson.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        const evaluatorDetailsExcel = await convertJsonToExcel(
            evaluatorDetailsJson
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "evaluatorDetails.xlsx"
        );
        res.end(evaluatorDetailsExcel, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === 'production' ? null : error.stack,
        });
    }
}

exports.clearFacultyTable = async (req, res) => {
    try {
        const department_name = req.department_name;
        const faculty = await clearFacultyTable(department_name);
        return res.status(200).json({
            success: true,
            message: "Faculty table cleared successfully.",
            data: faculty,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.clearStudentTable = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number, degree} = req.query;
        if (!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        const student = await clearStudentTable(department_name ,semester_number , degree);
        return res.status(200).json({
            success: true,
            message: "Student table cleared successfully.",

        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.clearProjectTable = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number, degree} = req.query;
        if (!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        const project = await clearProjectTable(department_name , semester_number , degree);
        return res.status(200).json({
            success: true,
            message: "Project table cleared successfully.",

        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.clearAll = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number, degree} = req.query;

        if (!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,    
                message: "Please provide semester_number and degree.",
            });
        }

        const faculty = await clearFacultyTable(department_name);
        const student = await clearStudentTable(department_name ,semester_number , degree);
        const project = await clearProjectTable(department_name ,semester_number , degree);
        const week = await clearWeekTable(department_name ,semester_number , degree);
        const report = await clearReportTable(department_name ,semester_number , degree);

        return res.status(200).json({
            success: true,
            message: "Students , Faculties , Projects , Weeks , Reports cleared successfully.",
            data: report,
        });

    } catch (error) {
        console.log(error)
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.clearWeekTable = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number, degree} = req.query;
        if (!semester_number || !degree) {
            return res.status(200).json({
                success : false,
                statusCode : 404,
                message : "Please provide degree ans semester_number."
            })
        }
        const week = await clearWeekTable(department_name , semester_number , degree);
        return res.status(200).json({
            success: true,
            message: "Week table cleared successfully.",

        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.downloadFacultyDataExcel = async (req, res) => {
    try {
        const department_name = req.department_name;
        const facultyDetails = await fetchFacultyDetailsByDepartment(
            department_name
        );

        const facultyDetailsJson = JSON.parse(JSON.stringify(facultyDetails));

        if (facultyDetailsJson.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        const facultyDetailsExcel = await convertJsonToExcel(
            facultyDetailsJson
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "facultyDetails.xlsx"
        );
        res.end(facultyDetailsExcel, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.downloadStudentDataExcel = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number , degree} = req.query;
        const studentDetails = await fetchStudentDetailsBySemester(
            department_name,
            semester_number,
            degree
        );

        const studentDetailsJson = JSON.parse(JSON.stringify(studentDetails));

        if (studentDetailsJson.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        const studentDetailsExcel = await convertJsonToExcel(
            studentDetailsJson
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "studentDetails.xlsx"
        );
        res.end(studentDetailsExcel, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.downloadProjectDataExcel = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number , degree} = req.query;

        if(!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        const projectDetails = await fetchProjectDetailsBySemester(
            department_name,
            semester_number,
            degree
        );

        const projectDetailsJson = JSON.parse(JSON.stringify(projectDetails));

        if (projectDetailsJson.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        const projectDetailsExcel = await convertJsonToExcel(
            projectDetailsJson
        );

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "projectDetails.xlsx"
        );
        res.end(projectDetailsExcel, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.downloadWeekDataExcel = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {semester_number , degree} = req.query;
        if(!semester_number || !degree) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide semester_number and degree.",
            });
        }
        const weekDetails = await fetchWeekDetailsBySemester(department_name , semester_number, degree);

        const weekDetailsJson = JSON.parse(JSON.stringify(weekDetails));

        if (weekDetailsJson.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        const weekDetailsExcel = await convertJsonToExcel(weekDetailsJson);

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "weekDetails.xlsx"
        );
        res.end(weekDetailsExcel, "binary");
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.fetchStudentReport = async (req, res) => {
    try {
        const { week_no } = req.body;
        const student_id = req.body.student_id.toUpperCase();
        const department_name = req.department_name;

        const { student } = await findStudentById(student_id);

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
        }

        const report = (await fetchStudentReport(student_id, week_no))[0];

        if (!report || report.report_link === null) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report not found.",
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

exports.fetchOverallStudentReport = async (req, res) => {
    try {
        const id = req.user.id.toUpperCase();
        const department_name = req.department_name;
        const {degree , semester_number} = req.query;

        if(!degree || !semester_number){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide degree and semester."
            })
        }

        const reports = await fetchReportsDepartmentWise(department_name , degree , semester_number);

        const reportsJson = JSON.parse(JSON.stringify(reports));

        const reportsExcel = await overallReportExcel(reportsJson);

        if (!reportsExcel) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No data found.",
            });
        }

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" +
            `${id}_${department_name.toUpperCase()}_Report.xlsx`
        );
        res.end(reportsExcel, "binary");
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.fetchAllStudentsMainPage = async (req, res) => {
    try {
        const department_name = req.department_name;
        const {degree , semester_number} = req.query;
        
        if(!degree || !semester_number){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide degree and semester_number"
            })
        }
        const report = await fetchAllStudentsMainPage(department_name , degree , semester_number);

        if (!report) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Reports not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Reports fetched successfully.",
            data: report,
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.downloadAllReports = async (req, res) => {
    try {
        const id = req.user.id.toUpperCase();
        const department_name = req.department_name.toUpperCase();
        const folderPath = path.join(
            process.cwd(),
            "public",
            "uploads",
            "reports",
            department_name
        );

        if (!fs.existsSync(folderPath)) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No reports found.",
            });
        }

        const files = fs.readdirSync(folderPath);

        if (files.length === 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "No reports found.",
            });
        }

        const zip = new JSZip();

        // Function to recursively add files and subdirectories to the ZIP archive

        const addFileToZip = (
            folderPath,
            zip,
            parentFolderName = `${department_name}_Reports`
        ) => {
            const files = fs.readdirSync(folderPath);
            files.forEach((file) => {
                const filePath = path.join(folderPath, file);
                const stats = fs.statSync(filePath);
                if (stats.isFile()) {
                    zip.file(
                        `${parentFolderName}/${file}`,
                        fs.readFileSync(filePath)
                    );
                } else if (stats.isDirectory()) {
                    const folderName = `${parentFolderName}/${file}`;
                    const newFolderPath = path.join(folderPath, file);
                    zip.folder(folderName);
                    addFileToZip(newFolderPath, zip, folderName);
                }
            });
        };

        addFileToZip(folderPath, zip);

        const zipFileName = `${id}_${department_name}_Reports.zip`;
        const zipFolderPath = path.join(
            process.cwd(),
            "public",
            "uploads",
            "all-reports",
            department_name
        );

        if (!fs.existsSync(zipFolderPath)) {
            fs.mkdirSync(zipFolderPath, { recursive: true });
        }

        const zipFilePath = path.join(zipFolderPath, zipFileName);

        zip.generateNodeStream({ type: "nodebuffer", streamFiles: true })
            .pipe(fs.createWriteStream(zipFilePath))
            .on("finish", () => {
                const file = fs.readFileSync(zipFilePath);
                res.setHeader("Content-Type", "application/zip");
                res.setHeader(
                    "Content-Disposition",
                    "attachment; filename=" + zipFileName
                );
                res.end(file, "binary");
                fs.unlinkSync(zipFilePath);
            });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.insertExamDetailsExcel = async (req, res) => {
    try {
        const { exam_id } = req.body;
        const department_name = req.department_name.toLowerCase();

        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an excel file.",
            });
        } else if (
            req.file.mimetype !==
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" &&
            req.file.mimetype !== "application/vnd.ms-excel"
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload a valid excel file.",
            });
        }

        const workbook = new ExcelJS.Workbook();
        await workbook.xlsx.load(req.file.buffer);
        const sheet = workbook.getWorksheet(1);

        let errorOccured = false;
        sheet.eachRow((row, rowNumber) => {
            // Assuming the first row contains column headers
            // Fetch column names and compare with valid column names
            if (rowNumber === 1) {
                const rowData = {};
                const excelColumnNames = [];
                row.eachCell((cell, colNumber) => {
                    const headerCell = sheet.getRow(1).getCell(colNumber);
                    const header = headerCell.result === undefined ? headerCell.value : headerCell.result.toString().trim();

                    // Get the calculated value of the cell if it has a formula, or get the raw value if it's a regular cell.
                    let value = cell.result !== undefined ? cell.result : cell.value;

                    if (value.hyperlink) {
                        value = value.text.toString().trim();
                    }
                    excelColumnNames.push(header);
                });

                const validColumnNames = [
                    "project_id",
                    "evaluator_id",
                ];

                const invalidColumnNames = excelColumnNames.filter(
                    (columnName) => {
                        return !validColumnNames.includes(columnName);
                    }
                );
                if (invalidColumnNames.length > 0) {
                    errorOccured = true;
                }
            }
        });

        if (errorOccured) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Invalid column names! download the sample excel file and try again.",
            });
        }

        const examDetailsExcel = await convertExcelToJson(req.file.buffer);

        let project = await fetchAllProjectid(department_name);
        let evaluators = await fetchEvalutorDetails(department_name);

        project = project.map((project) => {
            return project.project_id;
        });

        //create a map where evaluator_id is key and exam_id is value
        const evaluatorMap = new Map();
        evaluators.forEach((evaluator) => {
            evaluatorMap.set(evaluator.evaluator_id, evaluator.exam_id);
        });

        const evaluators_id = evaluators.map((evaluator) => {
            return evaluator.evaluator_id;
        });

        let nonExistingProjects = [];
        let nonExistingEvaluators = [];

        for (const exam of examDetailsExcel) {
            exam.project_id = exam.project_id == null ? null : exam.project_id.toUpperCase();
            exam.evaluator_id = exam.evaluator_id == null ? null : exam.evaluator_id.toUpperCase();

            if (exam.evaluator_id == null) {
                return res.status(200).json({
                    success: false,
                    statusCode: 400,
                    message: "Evaluator id cannot be null.",
                });
            }

            if (evaluatorMap.get(exam.evaluator_id) != exam_id) {
                return res.status(200).json({
                    success: false,
                    statusCode: 400,
                    message: `Evaluator ${exam.evaluator_id} is not assigned to exam ${exam_id}.`,
                });
            }

            if (!project.includes(exam.project_id) && exam.project_id != null) {
                nonExistingProjects.push(exam.project_id);
            }

            if (!evaluators_id.includes(exam.evaluator_id) && exam.evaluator_id != null) {
                nonExistingEvaluators.push(exam.evaluator_id);
            }
        }

        if (nonExistingProjects.length > 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please check the project_id. Some of them doesn't exist in database.",
                data: {
                    nonExistingProjects,
                },
            });
        } else if (nonExistingEvaluators.length > 0) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please check the evaluator_id. Some of them doesn't exist in database.",
                data: {
                    nonExistingEvaluators,
                },
            });
        }

        const examDetailsInsert = await insertExamDetailsExcel(examDetailsExcel, exam_id, department_name);

        if (!examDetailsInsert.success && examDetailsInsert.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: examDetailsInsert.message,
                data: examDetailsInsert.data,
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            count: examDetailsExcel.length,
            message: `Total ${examDetailsExcel.length} Project ID's inserted successfully.`,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.createExam = async (req, res) => {
    try {
        const { exam_name, noOfEvalCriteria, maxEvalMarks } = req.body;
        const {degree , semester_number} = req.query;
        const department_name = req.department_name.toLowerCase();

        if (!exam_name || !noOfEvalCriteria || !maxEvalMarks || !degree || !semester_number) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide all the required fields.",
            });
        }

        if (maxEvalMarks.length != noOfEvalCriteria)
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Number of evaluation criteria and number of max evaluation marks should be equal.",
            });

        const exam_json = {
            "exam_name": exam_name,
            "noOfEvalCriteria": noOfEvalCriteria,
            "department_name": department_name,
            "degree" : degree,
            "semester_number" : semester_number,
            "status": "active"
        }

        exam_json.exam_id = `EXAM${degree}${department_name}-${semester_number}${exam_name}`.toUpperCase();

        const exam = await createExam(exam_json);
        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: exam.message,
            });
        }

        const EvalMarks = await insertEvalMarksDetails(exam_json.exam_id, maxEvalMarks);
        if (!EvalMarks.success && EvalMarks.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: EvalMarks.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Exam details inserted successfully.",
            data: { "exam_id": exam_json.exam_id },
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.removeExam = async (req, res) => {
    try {
        const { exam_id } = req.body;
        const department_name = req.department_name.toLowerCase();

        const exam = await removeExam(exam_id, department_name);
        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: exam.message,
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Exam details removed successfully.",
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.fetchAllExam = async (req, res) => {
    try {
        const department_name = req.department_name.toLowerCase();
        const {degree , semester_number} = req.query;

        if(!degree || !semester_number){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide degree and semester"
            })
        }
        const exam = await fetchAllExamByDepartment(department_name , degree , semester_number);
        if (!exam) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Exam not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Exam fetched successfully.",
            data: exam,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.fetchOverallEvaluationReport = async (req, res) => {
    try {
        const { exam_id } = req.body
        const department_name = req.department_name.toLowerCase();

        const exam = await fetchOverallEvaluationReport(exam_id, department_name);

        if (!exam) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Exam not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam fetched successfully.",
            data: exam,
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.fetchEvaluationReportByEvaluatorId = async (req, res) => {
    try {
        const { exam_id, evaluator_id } = req.body
        const department_name = req.department_name.toLowerCase();

        const exam = await fetchEvaluationReportByEvaluatorId(exam_id, evaluator_id, department_name);

        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Exam not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam fetched successfully.",
            data: exam,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.fetchEvaluatorByExamID = async (req, res) => {
    try {
        const { exam_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        const evaluator = await fetchEvaluatorByExamID(exam_id, department_name);

        if (!evaluator) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Evaluator not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Evaluator fetched successfully.",
            data: evaluator,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.downloadEvaluationDataExcel = async (req, res) => {
    try {
        const { exam_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        const { EvaluationData, maxEvallength } = await fetchOverallEvaluationReport(exam_id, department_name);

        if (!EvaluationData) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Exam not found.",
            });
        }

        const examJson = JSON.parse(JSON.stringify(EvaluationData));

        const examDetailsExcel = await evaluationReportByExamIDExcel(examJson, maxEvallength);

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + "EvaluationReport.xlsx"
        );
        res.end(examDetailsExcel, "binary");
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.downloadEvaluationDataExcelByEvaluatorId = async (req, res) => {
    try {
        const { exam_id, evaluator_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        const { EvaluationData, maxEvallength } = await fetchEvaluationReportByEvaluatorId(exam_id, evaluator_id, department_name);
        console.log(EvaluationData);
        if (!EvaluationData) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Exam not found.",
            });
        }

        const examJson = JSON.parse(JSON.stringify(EvaluationData));

        const examDetailsExcel = await evaluationReportByExamIDExcel(examJson, maxEvallength);

        // return res.status(200).json({
        //     success: true,
        //     message: "Exam fetched successfully.",
        //     data: examJson,
        // });

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        res.setHeader(
            "Content-Disposition",
            "attachment; filename=" + `EvaluationReport_${evaluator_id}.xlsx`
        );
        res.end(examDetailsExcel, "binary");
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.downloadEvaluationDataPDFByEvaluatorId = async (req, res) => {
    try {
        const { exam_id, evaluator_id } = req.params;
        const department_name = req.department_name;

        const { EvaluationData, maxEvallength } = await fetchEvaluationReportByEvaluatorId(exam_id, evaluator_id, department_name);

        if (!EvaluationData) {
            return res.status(400).json({
                success: false,
                message: "Exam not found.",
            });
        }

        const examJson = JSON.parse(JSON.stringify(EvaluationData));

        const examDetailsPDF = await evaluationReportByEvaluatorIDPDF(examJson, maxEvallength);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("Content-Disposition", `attachment; filename=EvaluationReport_${evaluator_id}.pdf`);
        res.send(examDetailsPDF);
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.releaseExamResult = async (req, res) => {
    try {
        const { exam_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        const exam = await releaseExamResult(exam_id, department_name);

        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: exam.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Exam result released successfully.",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.unlockEvaluation = async (req, res) => {
    try {
        const { id } = req.body;
        const { exam_id, evaluator_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        if (!exam_id || !evaluator_id) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide the exam_id and evalutor_id.",
            });
        }

        const parsingData = {
            id: id,
            exam_id: exam_id,
            evaluator_id: evaluator_id,
            department_name: department_name
        }

        const exam = await unlockEvaluation(parsingData);

        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: exam.message,
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Evaluation unlocked successfully.",
        });
    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        })
    }
}

/* exports.lockEvaluation = async (req, res) => {
    try {
        const { id } = req.body;
        const { exam_id, evaluator_id } = req.params;
        const department_name = req.department_name.toLowerCase();

        if (!exam_id || !evaluator_id) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide the exam_id and evalutor_id.",
            });
        }

        const parsingData = {
            id: id,
            exam_id: exam_id,
            evaluator_id: evaluator_id,
            department_name: department_name
        }

        const exam = await lockEvaluation(parsingData);

        if (!exam.success && exam.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: exam.message,
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Evaluation locked successfully.",
        });

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        })
    }
} */


exports.updateCompanyApproval = async (req, res) => {
    try {
        const { id } = req.user;
        const {company_id , student_id, company_approval ,comment } = req.body;
        // console.log(company_id);
        const department_name = req.department_name.toLowerCase();

        if (!company_id || !student_id || !company_approval) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide the company_id , student_id and company_approval.",
            });
        }
        if(company_approval === APPROVAL_STATUS.REJECTED && !comment){
            return res.status(200).json({
                success : false,
                statusCode : 400,
                message : "Please provide the reason of reject."
            })
        }

        const project = await updateCompanyApproval(company_id ,student_id, company_approval, department_name ,comment);

        if (!project.success && project.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: project.message,
            });
        }

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: project.message
        });

    } catch (error) {
        console.log(error)
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        })
    }
}

exports.fetchCompanyApprovalRequest = async (req, res) => {
    try {
        const department_name = req.department_name.toLowerCase();

        const companyReq = await fetchCompanyApprovalRequest(department_name);
        // console.log(companyReq.rejected);

        if (!companyReq) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Company Request(s) not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Company Request(s) fetched successfully.",
            data: companyReq,
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        })
    }
}

exports.getProjectIdFormat = async (req, res) => {
    try {
        const { degree, semester_number} = req.query;
        const department_name = req.department_name.toLowerCase();


        if (!degree || !semester_number || !department_name) {
            return res.status(400).json({
                success: false,
                message: "Please provide degree, semester number and department name.",
            });
        }

        const semester = await getProjectIdFormat(department_name, degree, semester_number);

        if (!semester) {
            return res.status(400).json({
                success: false,
                message: "Project ID format not found for this department/degree/semester.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Project ID format fetched successfully.",
            data: semester,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.projectIdAllocation = async (req, res) => {
    try {
        const { student_list, project_id, degree, semester_number,faculty_guide_id } = req.body;
        const department_name = req.department_name.toLowerCase();

        if (!student_list || student_list.length === 0 || !degree || !semester_number) {
            return res.status(400).json({
                success: false,
                message: "Please provide student list, degree and semester number.",
            });
        }

        const result = await projectIdAllocation(
            student_list,
            department_name,
            project_id,
            degree,
            semester_number,
            faculty_guide_id
        );

        if (!result.success) {
            return res.status(400).json(result);
        }
        let msg;
        if (project_id === null && faculty_guide_id === null) {
            msg = `Selected students have been fully unallocated (project & guide removed).`;
        } else if (project_id === null && faculty_guide_id !== null) {
            msg = `Guide ID ${faculty_guide_id} allocated to selected students.`;
        } else if (project_id !== null && faculty_guide_id === null) {
            msg = `Project ID ${result.project_id} allocated and guide removed for selected students.`;
        } else {
            msg = `Project ID ${result.project_id} and guide ID ${faculty_guide_id} allocated successfully to selected students.`;
        }

        return res.status(200).json({
            success: true,
            message: msg,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
// exports.projectIdAllocation = async (req, res) => {
//     try {
//         const { id } = req.user;
//         const { project_id, student_list } = req.body;
//         const department_name = req.department_name.toLowerCase();

//         const allocateProjectID = await projectIdAllocation(id, project_id, student_list, department_name);

//         return res.status(200).json({
//             success: true,
//             message: "Project Id allocated successfully.",
//         });
//     } catch (error) {
//         console.log(error);
//         res.status(500).json({
//             success: false,
//             statusCode: 500,
//             message: error.message,
//         })
//     }
// }

// exports.availableProjectId = async (req, res) => {
//     try {
//         const department_name = req.department_name.toLowerCase();

//         const project = await fetchAvailableProjectid(department_name);

//         if (!project) {
//             return res.status(200).json({
//                 success: false,
//                 statusCode: 400,
//                 message: "Project not found.",
//             });
//         }

//         res.status(200).json({
//             success: true,
//             message: "Project fetched successfully.",
//             data: project,
//         });
//     } catch (error) {
//         console.log(error);
//         return res.status(500).json({
//             success: false,
//             statusCode: 500,
//             message: error.message,
//         });
//     }
// }

exports.availableProjectId = async (req, res) => {
    try {
        const department_name = req.department_name.toLowerCase();
        const { degree, semester_number } = req.query;

        if (!degree || !semester_number) {
            return res.status(400).json({
                success: false,
                message: "Please provide degree and semester number.",
            });
        }

        const data = await fetchAvailableProjectId(
            department_name,
            degree,
            semester_number
        );

        if (!data || !data.prefix) {
            return res.status(400).json({
                success: false,
                message:
                    "Project ID format not found for this department/degree/semester.",
            });
        }
        res.status(200).json({
            success: true,
            message: "Available project IDs fetched successfully.",
            data,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.updateProjectIdFormat = async (req, res) => {
    try {
        const { degree, semester, project_id_format} = req.body;
        const department_name = req.department_name.toLowerCase();

        if (!degree || !semester || !project_id_format) {
            return res.status(400).json({
                success: false,
                message:
                    "Please provide the degree, semester and project_id_format.",
            });
        }

        const result = await updateSemesterProjectIdFormat(
            department_name,
            degree,
            semester,
            project_id_format
        );

        if (!result.success) {
            return res.status(400).json(result);
        }

        return res.status(200).json({
            success: true,
            message: "Project ID format updated successfully.",
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

exports.fetchAllDegreeSemester = async (req, res) => {
    try {
        const department_name = req.department_name.toLowerCase();

        const degreeDetails = await fetchAllDegreeSemester(department_name);

        if (!degreeDetails) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Degree details not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Degree details fetched successfully.",
            data: degreeDetails,
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

exports.insertDegreeSemester = async (req, res) => {
    try {
        const { degree, semester } = req.body;
        const department_name = req.department_name.toLowerCase();


        if (!degree || !semester) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide the degree and semester.",
            });
        }

        const degreeSemester = await insertDegreeSemester(degree, semester, department_name);

        if (!degreeSemester.success && degreeSemester.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: degreeSemester.message,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Degree details inserted successfully.",
            data: degreeSemester,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}

// exports.updateProjectIdFormat = async (req, res) => {
//     try {
//         const { degree, semester, project_id_format } = req.body;
//         const department_name = req.department_name.toLowerCase();

//         if (!degree || !semester || !project_id_format) {
//             return res.status(200).json({
//                 success: false,
//                 statusCode: 400,
//                 message: "Please provide the degree, semester and project_id_format.",
//             });
//         }
        
//         const degreeDetails = await fetchAllDegreeSemester(department_name);

//         const fetchProject_id_format = degreeDetails.map((degreeSemester) => {
//             return degreeSemester.project_id_format === project_id_format;
//         })

//         console.log(fetchProject_id_format);

//         return res.status(200).json({
//             success: true,
//             message: "Project id format updated successfully.",
//             data: project_id_format,
//         });

//     } catch (error) {
//         console.log(error);
//         return res.status(500).json({
//             success: false,
//             statusCode: 500,
//             message: error.message,
//         });
//     }
// }

exports.fetchStudentsForProject = async(req , res) => {
    try {
        const {degree , semester_number } = req.query;
        const department_name = req.department_name.toLowerCase();
        if(!degree || !semester_number){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please provide the degree and semester_number.",
            });
        }

        const students = await fetchStudentsForProject(department_name , degree , semester_number);

        return res.status(200).json({
            success : true,
            message : "Students fetch successfully",
            data : students
        })
    } catch (error) {
        return res.status(500).json({
            success : false,
            statusCode : 500,
            message : error.message
        })
    }
}

exports.guideForProject = async(req , res) => {
    try {
        const {semester_number , degree} = req.query;
        const department_name = req.department_name.toLowerCase();

         if (!department_name || !semester_number || !degree) {
            return res.status(400).json({
                success: false,
                message: "Missing required query parameters: department_name, degree, or semester_number"
            });
        }

        const guides = await fetchAllGuides(department_name ,degree , semester_number);

         if (guides.message === false) {
            return res.status(404).json({
                success: false,
                message: guides.data
            });
        }

        return res.status(200).json({
            success : true,
            message : "Guides fetched successfully",
            data : guides
        })
    } catch (error) {
        return res.status(500).json({
            success : false,
            statusCode : 500,
            message : error.message
        })
    }
}

// exports.unallocatedStudents = async(req , res) => {
//     try {
//         const {degree , semester_number} = req.query;
//         const department_name = req.department_name.toLowerCase();

//         if(!degree || !semester_number){
//             return res.status(200).json({
//                 success : false,
//                 statusCode : 400,
//                 message : "Please provide the degree and semester_number."
//             })
//         }

//         const unallocatedStudents = await fetchUnallocatedStudents(department_name , degree , semester_number);

//         return res.status(200).json({
//             success : true,
//             message : "Students fetch successfully.",
//             data : unallocatedStudents
//         })
//     } catch (error) {
//         return res.status(500).json({
//             success : false,
//             statusCode : 500,
//             message : error.message
//         })
//     }
// }

// exports.allocatedStudents = async(req , res) => {
//     try {
//         const {degree , semester_number} = req.query;
//         const department_name = req.department_name.toLowerCase();

//         if(!degree || !semester_number){
//             return res.status(200).json({
//                 success : false,
//                 statusCode : 400,
//                 message : "Please provide degree and semester_number."
//             })
//         }
//         const allocatedStudents = await fetchAllocatedStudents(department_name , degree , semester_number);

//         return res.status(200).json({
//             success : true,
//             message : "Students fetch successfully.",
//             data : allocatedStudents
//         })
//     } catch (error) {
//         return res.status(500).json({
//             success : false,
//             statusCode : 500,
//             message : error.message
//         })
//     }
// }
exports.searchProjectById = async (req, res) => {
    try {
        const { project_id, degree , semester_number } = req.query;
        const department_name = req.department_name.toLowerCase();

        if (!project_id) {
            return res.status(400).json({
                success: false,
                message: "Please provide a project ID to search.",
            });
        }

        if (!/^[A-Za-z0-9]{1,}$/.test(project_id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid project ID format. Please provide either a full project ID or a number (1-3 digits).",
            });
        }

        const result = await fetchProjectAndStudentsByProjectId(project_id, department_name,degree,semester_number);

        if (!result.success) {
            const statusCode = result.message.includes('Project not found') ? 404 : 500;
            return res.status(statusCode).json(result);
        }

        return res.status(200).json({
            success: true,
            message: "Project and associated students fetched successfully.",
            data: result,
        });

    } catch (error) {
        console.error("Error in searchProjectById controller:", error);
        return res.status(500).json({
            success: false,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
}

exports.takeDBBackup = async (req, res) => {
    try {
        const backupPath = await fetchTablesAndGenerateSQL();
        const fileName = backupPath.split('/').pop();
        const result = await uploadToDrive(backupPath, fileName);

        // Optional: Delete the local file after upload
        fs.unlinkSync(backupPath);

        res.json({
            message: 'SQL backup uploaded to Google Drive',
            fileId: result.id,
            fileName: result.name,
        });
    } catch (err) {
        console.error('Backup Error:', err);
        res.status(500).json({ error: 'Failed to create and upload SQL backup' });
    }
}

exports.fetchAllStudentsDetails = async (req, res) => {
    try {
        const {degree , semester_number} = req.query;
        if (!degree || !semester_number) {
            return res.status(400).json({
                success: false,
                message: "Please provide degree and semester number."
            });
        }
        const department_name = req.department_name.toLowerCase();
        const studentsDetails = await fetchAllStudentsDetails(department_name,degree,semester_number);

        if (!studentsDetails) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Students details not found.",
            });
        }
        // console.log(studentsDetails);
        res.status(200).json({
            success: true,
            message: "Students details fetched successfully.",
            data: studentsDetails,
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
}