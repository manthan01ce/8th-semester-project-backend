const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const { STATUS, APPROVAL_STATUS } = require('../utils/constant');

const Student = sequelize.define(
    'students',
    {
        id: {
            type: Sequelize.STRING,
            field: 'id',
            unique: true,
            primaryKey: true,
        },
        first_name: {
            type: Sequelize.STRING,
            field: 'first_name',
        },
        last_name: {
            type: Sequelize.STRING,
            field: 'last_name',
        },
        email: {
            type: Sequelize.STRING,
            field: 'email',
        },
        password: {
            type: Sequelize.STRING,
            field: 'password',
        },
        department_name: {
            type: Sequelize.STRING,
            field: 'department_name',
        },

        counsellor_id: {
            type: Sequelize.STRING,
            field: 'counsellor_id',
        },
        degree: {
            type: Sequelize.STRING,
            field: 'degree',
        },
        currentsemester: {
            type: Sequelize.INTEGER,
            field: 'currentsemester',
        },
        middle_name: {
            type: Sequelize.STRING,
            field: 'middle_name',
        },
        personal_email: {
            type: Sequelize.STRING,
            field: 'personal_email',
        },
        phone: {
            type: Sequelize.DECIMAL(10, 0),
            field: 'phone',
        },
        linkedin: {
            type: Sequelize.STRING(300),
            field: 'linkedin',
        },
        
        
        // company_id: {
        //     type: Sequelize.STRING,
        //     field: 'company_id',
        // },

        // compnay_address: {
        //     type: Sequelize.STRING(500),
        //     field: 'compnay_address',
        // },
        // company_number: {
        //     type: Sequelize.DECIMAL(10, 0),
        //     field: 'company_number',
        // },
        // company_city: {
        //     type: Sequelize.STRING,
        //     field: 'company_city',
        // },
        // comapny_pincode: {
        //     type: Sequelize.INTEGER,
        //     field: 'comapny_pincode',
        // },
        // Joining_date: {
        //     type: Sequelize.DATE,
        //     field: 'Joining_date',
        // },
        // external_guide_name: {
        //     type: Sequelize.STRING,
        //     field: 'external_guide_name',
        // },
        // external_guide_email: {
        //     type: Sequelize.STRING,
        //     field: 'external_guide_email',
        // },
        // HR_name: {
        //     type: Sequelize.STRING,
        //     field: 'HR_name',
        // },
        // HR_email: {
        //     type: Sequelize.STRING,
        //     field: 'HR_email',
        // },
        // HR_contact: {
        //     type: Sequelize.DECIMAL(10, 0),
        //     field: 'HR_contact',
        // },
        // stipend: {
        //     type: Sequelize.INTEGER,
        //     field: 'stipend',
        // },        
        
        status: {
            type: Sequelize.ENUM(STATUS.INACTIVE, STATUS.ACTIVE),
            field: 'status',
            defaultValue: STATUS.ACTIVE,
        },
    },
    {
        timestamps: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        freezeTableName: true,
    },
);

module.exports = Student;
