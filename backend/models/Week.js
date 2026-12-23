const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Week = sequelize.define(
    'weeks',
    {
        week_no: {
            type: Sequelize.INTEGER,
            field: 'week_no',
        },
        start_date: {
            type: Sequelize.DATEONLY,
            field: 'start_date',
        },
        end_date: {
            type: Sequelize.DATEONLY,
            field: 'end_date',
        },
        department_name: {
            type: Sequelize.STRING,
            field: 'department_name',
        },
        degree : {
            type : Sequelize.STRING,
            field : 'degree'
        },
        semester_number: {
            type : Sequelize.INTEGER,
            field: 'semester_number'
        }
    },
    {
        primaryKey: ['week_no', 'department_name'],
        timestamps: true,
        underscored: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        freezeTableName: true,
    },
);

module.exports = Week;
