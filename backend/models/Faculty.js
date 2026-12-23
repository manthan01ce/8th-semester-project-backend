const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const { STATUS } = require('../utils/constant');

const Faculty = sequelize.define(
    'faculties',
    {
        id: {
            type: Sequelize.STRING,
            field: 'id',
            unique: true,
            primaryKey: true,
        },
        faculty_name: {
            type: Sequelize.STRING,
            field: 'faculty_name',
        },
        email: {
            type: Sequelize.STRING,
            field: 'email',
            unique: true,
        },
        password: {
            type: Sequelize.STRING,
            field: 'password',
        },
        department_name: {
            type: Sequelize.STRING,
            field: 'department_name',
        },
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

module.exports = Faculty;
