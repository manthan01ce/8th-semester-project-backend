const Sequelize = require("sequelize");
const sequelize = require("../config/db");
const { STATUS, APPROVAL_STATUS } = require("../utils/constant");

const Project_request_table = sequelize.define(
    "project_request_table",
    {
        id: {
            type: Sequelize.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        student_id: {
            type: Sequelize.STRING,
            field: "student_id",
        },
        project_title: {
            type: Sequelize.STRING,
            field: "project_title",
        },
        technology: {
            type: Sequelize.STRING,
            field: "technology",
        },
        tools: {
            type: Sequelize.STRING,
            field: "tools",
        },
        project_update_request_date: {
            type: Sequelize.DATE,
            field: "project_update_request_date",
        },
        flag_project_detail: {
            type: Sequelize.ENUM(
                APPROVAL_STATUS.PENDING,
                APPROVAL_STATUS.SUBMITTED,
                APPROVAL_STATUS.APPROVED,
                APPROVAL_STATUS.REJECTED
            ),
            field: "approval_status",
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
    },
    {
        timestamps: true,
        underscored: true,
        createdAt: "created_at",
        updatedAt: "updated_at",
        freezeTableName: true,
    }
);

Project_request_table.sync()
     .catch((err) => console.log(`Error: ${err}`));

module.exports = Project_request_table;