const fs = require("fs");
const path = require("path");
const {
    fetchStudentProjectDetails,
    updateReportStatus,
    fetchExamEvaluationReport,
    insertStudentDetails,
    fetchStudentDetails,
    insertStudentProjectDetails,
    requestNewCompany,
    updateCompanyDetails
} = require("../dao/student.dao");
const { WEEK_STATUS } = require("../utils/constant");

exports.fetchStudentProjectDetails = async (req, res) => {
    const id = req.user.id.toUpperCase();
    try {
        const studentDetails = await fetchStudentProjectDetails(id);

        if (!studentDetails) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: "Student Details not found",
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Student Details fetched successfully",
            data: studentDetails,
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: "Student Details could not be fetched",
            error: error.message,
        });
    }
};

exports.uploadStudentReport = async (req, res) => {
    try {
        const id = req.user.id.toUpperCase();
        const department_name = req.department_name;
        const week_no = Number(req.body.week_no);

        const studentDetails = await fetchStudentDetails(id, department_name);
        const report = studentDetails.reports.find(
            (report) => report.week_no === week_no
        );

        const currentDate = new Date();
        const startDate = new Date(report.start_date);
        let endDate = new Date(report.end_date);
        endDate.setHours(23, 59, 59, 999);
        const isBetween = currentDate >= startDate && currentDate <= endDate;

        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an PDF file.",
            });
        } else if (req.file.mimetype !== "application/pdf") {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an PDF.",
            });
        } else if (req.file.size > 10 * 1024 * 1024) {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "File size exceeds the 10 MB limit.",
            });
        } else if (!studentDetails) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: "Student Details not found",
            });
        } else if (studentDetails.department_name !== department_name) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "This Student does not belong to your Department.",
            });
        } else if (!isBetween && !(studentDetails.reports[week_no - 1].week_status === WEEK_STATUS.YELLOW)) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report submission date has expired.",
            });
        }

        const uploadedFileName = `${id}_${department_name.toUpperCase()}_W${week_no}.pdf`;
        const folderPath = path.join(
            process.cwd(),
            "public",
            "uploads",
            "reports",
            department_name.toUpperCase(),
            id
        );

        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }

        const filePath = path.join(folderPath, uploadedFileName);

        fs.writeFile(filePath, req.file.buffer, async (err) => {
            if (err) {
                return res.status(200).json({
                    success: false,
                    statusCode: 500,
                    message: "Failed to save the uploaded file.",
                });
            }

            const report_link = `/uploads/reports/${department_name.toUpperCase()}/${id}/${uploadedFileName}`;

            const report = await updateReportStatus(id, week_no, report_link);

            return res.status(200).json({
                success: true,
                statusCode: 200,
                message: "PDF file uploaded and saved successfully.",
                data: report,
            });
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

exports.downloadStudentReport = async (req, res) => {
    try {
        const id = req.user.id.toUpperCase();
        const department_name = req.department_name;
        const week_no = Number(req.body.week_no);

        const studentDetails = await fetchStudentProjectDetails(id);

        if (!studentDetails) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: "Student Details not found",
            });
        } else if (studentDetails.department_name !== department_name) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "This Student does not belong to your Department.",
            });
        } else if (
            !studentDetails.reports ||
            studentDetails.reports.length === 0
        ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Report Data not found.",
            });
        }

        const report = studentDetails.reports.find(
            (report) => report.week_no === week_no
        );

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

        return res.status(200).download(filePath);
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
};

exports.examEvalutionReport = async (req, res) => {
    try {
        const id = req.user.id.toUpperCase();
        const department_name = req.department_name;

        const examEvaluationReport = await fetchExamEvaluationReport(id, department_name);

        if (!examEvaluationReport.success && examEvaluationReport.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: examEvaluationReport.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Student Evaluation Report",
            data: examEvaluationReport,
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        });
    }
}

exports.insertStudentDetails = async (req, res) => {
    try {
        const { id, degree: dbDegree, currentsemester: dbCurrSem, last_name: dbLastName, email } = req.user;
        const { middle_name, personal_email, phone, linkedin } = req.body;
        const department_name = req.department_name;

        const inputData = {
            id,
            middle_name,
            phone,
            personal_email,
            linkedin,
            department_name
        }

        const studentDetails = await insertStudentDetails(inputData);

        if (!studentDetails.success && studentDetails.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: studentDetails.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Student Details updated successfully",
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        })
    }
}

exports.fetchStudentDetails = async (req, res) => {
    try {
        const { id } = req.user;
        const department_name = req.department_name.toLowerCase();

        const studentDetails = await fetchStudentDetails(id, department_name);

        if (!studentDetails.success && studentDetails.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 404,
                message: studentDetails.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Student Details fetched successfully",
            data: studentDetails,
        });
    } catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack,
        })
    }
}

exports.insertStudentProjectDetails = async (req, res) => {
    try {
        const { id } = req.user;
        const { project_title, technology, tools } = req.body;
        const department_name = req.department_name.toLowerCase();
        const degree = req.user.degree;
        const currentsemester = req.user.currentsemester;

        if(!project_title || !technology || !tools || !degree || !currentsemester){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please fill all the fields",
            });
        }

        const inputData = {
            id,
            project_title,
            technology,
            tools,
            department_name,
            degree,
            currentsemester
        }

        const studentDetails = await insertStudentProjectDetails(inputData);

        if (!studentDetails.success && studentDetails.success === false) {
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: studentDetails.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: studentDetails.message,
        });

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack
        })
    }
}

exports.updateCompanyDetails = async (req, res) => {
    try {
        const { id } = req.user;
        const {
            company_address,
            company_city,
            company_pincode,
            company_contact,
            joining_date,
            external_guide_name,
            external_guide_contact,
            external_guide_email,
            HR_name,
            HR_email,
            HR_contact,
            stipend,
        } = req.body;
        const department_name = req.department_name.toLowerCase();

        if(!company_address || !company_city || !company_pincode || !company_contact || !joining_date || !external_guide_name || !external_guide_contact || !external_guide_email || !HR_name || !HR_email || !HR_contact || !stipend) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please fill all the fields",
            });
        }

        if(!(response = isValidCompanyAddress(company_address)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidPincode(company_pincode)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(company_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidEmail(HR_email)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(HR_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidStipend(stipend)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidJoiningDate(joining_date)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(external_guide_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidEmail(external_guide_email)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } 
        
        const inputData = {
            id,
            company_address,
            company_city,
            company_pincode,
            company_contact,
            joining_date,
            external_guide_name,
            external_guide_contact,
            external_guide_email,
            HR_name,
            HR_email,
            HR_contact,
            stipend,
            department_name
        };

        const companyDetails = await updateCompanyDetails(inputData);

        if(!companyDetails.success && companyDetails.success === false){
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: companyDetails.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: companyDetails.message,
        })
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack
        })
    }
}

exports.requestNewCompany = async (req, res) => {
    try {
        const { id } = req.user;
        const {
            company_name,
            company_address,
            company_city,
            company_website,
            company_pincode,
            company_contact,
            joining_date,
            number_of_employees,
            no_of_branch_and_location,
            head_office_address,
            contacted_person_name,
            contacted_person_contact,
            contacted_person_email,
            HR_name,
            HR_email,
            HR_contact,
            client_of_company,
            how_you_get,
            reason_to_join,
            external_guide_name,
            external_guide_contact,
            external_guide_email,
            stipend,
            technology,
            current_company_project
        } = req.body;
        const company_update_request_date = new Date().toDateString();
        const department_name = req.department_name.toLowerCase();

        if(!company_name || !company_address || !company_city || !company_website || !company_pincode || !company_contact || !joining_date || !number_of_employees || !no_of_branch_and_location || !head_office_address || !contacted_person_name || !contacted_person_contact || !contacted_person_email || !HR_name || !HR_email || !HR_contact || !client_of_company || !how_you_get || !reason_to_join || !external_guide_name || !external_guide_contact || !external_guide_email ) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please fill all the fields",
            });
        }

        if(!(response = isValidCompanyAddress(head_office_address)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidPincode(company_pincode)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(company_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidEmail(contacted_person_email)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(contacted_person_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidEmail(HR_email)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(HR_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidStipend(stipend)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidJoiningDate(joining_date)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidContactNumber(external_guide_contact)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        } else if(!(response = isValidEmail(external_guide_email)).success){
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: response.message,
            });
        }

        const inputData = {
            id,
            company_name,
            company_website,
            company_city,
            company_address,
            company_pincode,
            company_contact,
            joining_date,
            number_of_employees,
            no_of_branch_and_location,
            head_office_address,
            contacted_person_name,
            contacted_person_contact,
            contacted_person_email,
            HR_name,
            HR_email,
            HR_contact,
            client_of_company,
            how_you_get,
            reason_to_join,
            external_guide_name,
            external_guide_contact,
            external_guide_email,
            stipend,
            company_update_request_date,
            department_name,
            technology,
            current_company_project
        }
        
        const newCompanyRequest = await requestNewCompany(inputData); 
        
        if(!newCompanyRequest.success && newCompanyRequest.success === false){
            return res.status(200).json({
                success: false,
                statusCode: 200,
                message: newCompanyRequest.message,
            });
        }

        return res.status(200).json({
            success: true,
            statusCode: 200,
            message: newCompanyRequest.message,
        })

    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack
        })
    }
}

exports.insertConfirmationLetter = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an confirmation letter file.",
            });
        } else if (req.file.mimetype !== "application/pdf") {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: "Please upload an PDF.",
            });
        } else if (req.file.size > 10 * 1024 * 1024) {
            return res.status(400).json({
                success: false,
                statusCode: 400,
                message: "File size exceeds the 10 MB limit.",
            });
        }

        const uploadedFileName = `${id}_${department_name.toUpperCase()}_confirmation_letter.pdf`;
        const folderPath = path.join(
            process.cwd(),
            "public",
            "uploads",
            "confirmation_letter",
            department_name.toUpperCase(),
            id
        );

        if (!fs.existsSync(folderPath)) {
            fs.mkdirSync(folderPath, { recursive: true });
        }

        const filePath = path.join(folderPath, uploadedFileName);

        fs.writeFile(filePath, req.file.buffer, async (err) => {
            if (err) {
                return res.status(200).json({
                    success: false,
                    statusCode: 500,
                    message: "Failed to save the uploaded file."
                })
            }

            const confirmation_letter_link = `/uploads/confirmation_letter/${department_name.toUpperCase()}/${id}/${uploadedFileName}`;

            return res.status(200).json({
                success: true,
                statusCode: 200,
                message: "Confirmation Letter uploaded successfully",
            });
        });
    } catch (error) {
        console.log(error);
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === "production" ? null : error.stack
        })
    }
}

//Validation functions
const isValidEmail = (email) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    // const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    return email && emailRegex.test(email) ? { success: true } : { success: false, message: "Invalid email format." };
};

const isValidCompanyAddress = (address) => {
    return address && address.length <= 500 ? { success: true } : { success: false, message: "Company Address should not exceed 500 characters." };
};

const isValidPincode = (pincode) => {
    const pincodeRegex = /^\d{6}$/;
    return pincode && pincodeRegex.test(pincode) ? { success: true } : { success: false, message: "Pincode must be exactly 6 digits." };
};

const isValidStipend = (stipend) => {
    return stipend === undefined || stipend >= 0 ? { success: true } : { success: false, message: "Stipend cannot be negative." };
};

const isValidJoiningDate = (date) => {
    if (!date) return { success: false, message: "Joining Date is required." };
    const today = new Date();
    const joiningDateObj = new Date(date);
    return !isNaN(joiningDateObj.getTime()) ? { success: true } : { success: false, message: "Invalid Joining Date." };
};

const isValidContactNumber = (contact) => {
    const contactRegex = /^\d{10}$/;
    return contact && contactRegex.test(contact) ? { success: true } : { success: false, message: "Contact must be exactly 10 digits." };
};