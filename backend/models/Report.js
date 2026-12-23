const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const { REPORT_STATUS } = require('../utils/constant');

const Report = sequelize.define(
    'reports',
    {
        student_id: {
            type: Sequelize.STRING,
            field: 'student_id',
        },
        evaluated_by: {
            type: Sequelize.STRING,
            field: 'evaluated_by',
        },
        week_no: {
            type: Sequelize.INTEGER,
            field: 'week_no',
        },
        department_name: {
            type: Sequelize.STRING,
            field: 'department_name',
        },
        semester_number: {
            type: Sequelize.INTEGER,
            field: 'semester_number'
        },
        degree: {
            type: Sequelize.STRING,
            field: 'degree',
            defaultValue: null,
        },
        submission_status: {
            type: Sequelize.ENUM(REPORT_STATUS.SUBMITTED, REPORT_STATUS.EVALUATED, REPORT_STATUS.RESUBMISSION),
            field: 'submission_status',
            defaultValue: REPORT_STATUS.PENDING,
        },
        evaluation_1: {
            type: Sequelize.INTEGER,
            field: 'evaluation_1',
            defaultValue: 0,
        },
        evaluation_2: {
            type: Sequelize.INTEGER,
            field: 'evaluation_2',
            defaultValue: 0,
        },
        evaluation_3: {
            type: Sequelize.INTEGER,
            field: 'evaluation_3',
            defaultValue: 0,
        },
        evaluation_4: {
            type: Sequelize.INTEGER,
            field: 'evaluation_4',
            defaultValue: 0,
        },
        total_marks: {
            type: Sequelize.INTEGER,
            field: 'total_marks',
            defaultValue: 0,
        },
        report_link: {
            type: Sequelize.STRING,
            field: 'report_link',
            defaultValue: null,
        },
        comments: {
            type: Sequelize.STRING,
            field: 'comments',
            defaultValue: null,
        },
    },
    {
        uniqueKeys: {
            unique_student_id: {
                fields: ['student_id', 'week_no'],
            },
        },
        timestamps: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        freezeTableName: true,
    },
);

module.exports = Report;
