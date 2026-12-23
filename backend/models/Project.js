const Sequelize = require("sequelize");
const sequelize = require("../config/db");
const { STATUS, APPROVAL_STATUS } = require("../utils/constant");

const Project = sequelize.define(
    "projects",
    {
        id: {
            type: Sequelize.INTEGER,
            field: "id",
            autoIncrement : true,
            primaryKey: true,
        },
        project_id: {
            type: Sequelize.STRING,
            field: "project_id",
        },
        project_name: {
            type: Sequelize.STRING,
            field: "project_name",
        },
        company_name: {
            type: Sequelize.STRING,
            field: "company_name",
        },
        student_id: {
            type: Sequelize.STRING,
            field: "student_id",
            unique: true,
        },
        faculty_guide_id: {
            type: Sequelize.STRING,
            field: "faculty_guide_id",
            allowNull: true,
        },
        project_type: {
            type: Sequelize.STRING,
            field: "project_type",
        },
        project_title: {
            type: Sequelize.STRING,
            field: 'project_title',
        },        
        technology: {
            type: Sequelize.STRING,
            field: 'technology',
        },
        tools: {
            type: Sequelize.STRING,
            field: 'tools',
        },
        project_approval_status: {
            type: Sequelize.ENUM(APPROVAL_STATUS.PENDING, APPROVAL_STATUS.SUBMITTED, APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED),
            field: 'project_approval_status',
            defaultValue: APPROVAL_STATUS.PENDING,
        },
        department_name: {
            type: Sequelize.STRING,
            field: "department_name",
        },
        semester_number: {
            type: Sequelize.INTEGER,
            field: "semester_number",
        },
        degree: {
            type: Sequelize.STRING,
            field: "degree",
        },
        status: {
            type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
            field: "status",
            defaultValue: STATUS.ACTIVE,
        },
    },
    {
        timestamps: true,
        underscored: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
        freezeTableName: true,
    }
);

module.exports = Project;

