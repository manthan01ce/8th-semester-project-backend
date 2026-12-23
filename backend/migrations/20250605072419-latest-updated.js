"use strict";

const { STATUS, APPROVAL_STATUS } = require("../utils/constant");
const { REPORT_STATUS } = require("../utils/constant");

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable("admins", {
            id: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true,
                primaryKey: true,
            },
            name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            password: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            status: {
                type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
                allowNull: false,
                defaultValue: STATUS.ACTIVE,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("company", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },

            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_website: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_address: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            company_city: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            company_pincode: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            company_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            joining_date: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            number_of_employees: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            no_of_branch_and_location: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            head_office_address: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            contacted_person_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            contacted_person_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            contacted_person_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            client_of_company: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            how_you_get: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            reason_to_join: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            external_guide_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            external_guide_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            external_guide_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            stipend: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            confirmation_letter_link: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            flag_company_details: {
                type: Sequelize.ENUM(
                    APPROVAL_STATUS.APPROVED,
                    APPROVAL_STATUS.PENDING,
                    APPROVAL_STATUS.REJECTED,
                    APPROVAL_STATUS.SUBMITTED
                ),
                allowNull: false,
                defaultValue: APPROVAL_STATUS.PENDING,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            comment: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            technology: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            current_company_project: {
                type: Sequelize.STRING,
                allowNull: true,
            },
        });
        await queryInterface.createTable("company_request_table", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },
            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_website: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_address: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            company_city: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            company_pincode: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            company_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            joining_date: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            number_of_employees: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            no_of_branch_and_location: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            head_office_address: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            contacted_person_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            contacted_person_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            contacted_person_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            HR_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            client_of_company: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            how_you_get: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            reason_to_join: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            external_guide_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            external_guide_contact: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            external_guide_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            stipend: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            confirmation_letter_link: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            flag_confirmation_letter: {
                type: Sequelize.ENUM(
                    APPROVAL_STATUS.PENDING,
                    APPROVAL_STATUS.SUBMITTED,
                    APPROVAL_STATUS.APPROVED,
                    APPROVAL_STATUS.REJECTED
                ),
                allowNull: false,
                defaultValue: APPROVAL_STATUS.PENDING,
            },
            company_update_request_date: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            flag_company_details: {
                type: Sequelize.ENUM(
                    APPROVAL_STATUS.PENDING,
                    APPROVAL_STATUS.SUBMITTED,
                    APPROVAL_STATUS.APPROVED,
                    APPROVAL_STATUS.REJECTED
                ),
                allowNull: false,
                defaultValue: APPROVAL_STATUS.PENDING,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            comment: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            technology: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            current_company_project: {
                type: Sequelize.STRING,
                allowNull: true,
            },
        });
        await queryInterface.createTable("departments", {
            name: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true,
                primaryKey: true,
            },
            institute_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("evaluationmaxscore", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },
            exam_id: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            EvalCriteria: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            MaxMarks: {
                type: Sequelize.INTEGER,
                allowNull: false,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("evaluators", {
            evaluator_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
            },
            evaluator_name: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            evaluator_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            evaluator_password: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            exam_id: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("exams", {
            exam_id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
            },
            exam_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            noOfEvalCriteria: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            release: {
                type: Sequelize.BOOLEAN,
                allowNull: true,
                defaultValue: false,
            },
            status: {
                type: Sequelize.STRING,
                allowNull: true,
                defaultValue: "active",
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("examdetails", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },
            exam_id: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            project_id: {
                type: Sequelize.STRING,
                allowNull: false,
            },
            evaluator_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });

        // Composite UNIQUE constraint to allow upsert
        await queryInterface.addConstraint("examdetails", {
            fields: ["exam_id", "project_id"],
            type: "unique",
            name: "unique_exam_project_pair",
        });

        await queryInterface.createTable("faculties", {
            id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
                unique: true,
            },
            faculty_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            email: {
                type: Sequelize.STRING,
                allowNull: true,
                unique: true,
            },
            password: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            status: {
                type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
                allowNull: true,
                defaultValue: STATUS.ACTIVE,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("institutes", {
            name: {
                type: Sequelize.STRING,
                allowNull: false,
                unique: true,
                primaryKey: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("projects", {
            id: {
                type: Sequelize.INTEGER,
                primaryKey: true,
                allowNull: false,
                autoIncrement: true,
            },
            project_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            company_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
                unique: true,
            },
            faculty_guide_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_type: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_title: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            technology: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            tools: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_approval_status: {
                type: Sequelize.ENUM(
                    APPROVAL_STATUS.PENDING,
                    APPROVAL_STATUS.SUBMITTED,
                    APPROVAL_STATUS.APPROVED,
                    APPROVAL_STATUS.REJECTED
                ),
                allowNull: false,
                defaultValue: APPROVAL_STATUS.PENDING,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            status: {
                type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
                allowNull: false,
                defaultValue: STATUS.ACTIVE,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("project_request_table", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },
            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_title: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            technology: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            tools: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            project_update_request_date: {
                type: Sequelize.DATE,
                allowNull: true,
            },
            approval_status: {
                type: Sequelize.ENUM(
                    APPROVAL_STATUS.PENDING,
                    APPROVAL_STATUS.SUBMITTED,
                    APPROVAL_STATUS.APPROVED,
                    APPROVAL_STATUS.REJECTED
                ),
                allowNull: false,
                defaultValue: APPROVAL_STATUS.PENDING,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("reports", {
            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            evaluated_by: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            week_no: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            submission_status: {
                type: Sequelize.ENUM(
                    REPORT_STATUS.SUBMITTED,
                    REPORT_STATUS.EVALUATED,
                    REPORT_STATUS.RESUBMISSION,
                    REPORT_STATUS.PENDING
                ),
                allowNull: false,
                defaultValue: REPORT_STATUS.PENDING,
            },
            evaluation_1: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            evaluation_2: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            evaluation_3: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            evaluation_4: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            total_marks: {
                type: Sequelize.INTEGER,
                allowNull: false,
                defaultValue: 0,
            },
            report_link: {
                type: Sequelize.STRING,
                allowNull: true,
                defaultValue: null,
            },
            comments: {
                type: Sequelize.STRING,
                allowNull: true,
                defaultValue: null,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });

        await queryInterface.addConstraint("reports", {
            fields: ["student_id", "week_no"],
            type: "unique",
            name: "unique_student_week",
        });
        await queryInterface.createTable("semesters", {
            id: {
                type: Sequelize.INTEGER,
                autoIncrement: true,
                allowNull: false,
                primaryKey: true,
            },
            department_name: {
                type: Sequelize.STRING,
                references: {
                    model: "departments",
                    key: "name",
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE",
                allowNull: false,
            },
            degree: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            semester_number: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            project_id_format: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            faculty_id: {
                type: Sequelize.STRING,
                references: {
                    model: "faculties",
                    key: "id",
                },
                onUpdate: "CASCADE",
                onDelete: "CASCADE",
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("students", {
            id: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
                unique: true,
            },
            first_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            last_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            password: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            counsellor_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            degree: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            currentsemester: {
                type: Sequelize.INTEGER,
                allowNull: true,
            },
            middle_name: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            personal_email: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            phone: {
                type: Sequelize.DECIMAL(10, 0),
                allowNull: true,
            },
            linkedin: {
                type: Sequelize.STRING(300),
                allowNull: true,
            },
            status: {
                type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
                allowNull: false,
                defaultValue: STATUS.ACTIVE,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.fn("NOW"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.fn("NOW"),
            },
        });
        await queryInterface.createTable("tokens", {
            id: {
                type: Sequelize.INTEGER,
                allowNull: false,
                unique: true,
                autoIncrement: true,
                primaryKey: true,
            },
            student_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            faculty_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            admin_id: {
                type: Sequelize.STRING,
                allowNull: true,
            },
            token: {
                type: Sequelize.STRING(500),
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
        await queryInterface.createTable("weeks", {
            week_no: {
                type: Sequelize.INTEGER,
                allowNull: false,
                primaryKey: true,
            },
            department_name: {
                type: Sequelize.STRING,
                allowNull: false,
                primaryKey: true,
            },
            start_date: {
                type: Sequelize.DATEONLY,
                allowNull: true,
            },
            end_date: {
                type: Sequelize.DATEONLY,
                allowNull: true,
            },
            created_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
            updated_at: {
                allowNull: false,
                type: Sequelize.DATE,
                defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
            },
        });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.dropTable("admins");
        await queryInterface.dropTable("company");
        await queryInterface.dropTable("company_request_table");
        await queryInterface.dropTable("departments");
        await queryInterface.dropTable("evaluationmaxscore");
        await queryInterface.dropTable("evaluators");
        await queryInterface.dropTable("exams");
        await queryInterface.dropTable("examdetails");
        await queryInterface.dropTable("faculties");
        await queryInterface.dropTable("institutes");
        await queryInterface.dropTable("projects");
        await queryInterface.dropTable("project_request_table");
        await queryInterface.dropTable("reports");
        await queryInterface.dropTable("semesters");
        await queryInterface.dropTable("students");
        await queryInterface.dropTable("tokens");
        await queryInterface.dropTable("weeks");
    },
};
