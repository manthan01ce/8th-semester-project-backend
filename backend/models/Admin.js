const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const { STATUS } = require('../utils/constant');

const Admin = sequelize.define(
    'admins',
    {
        id: {
            type: Sequelize.STRING,
            field: 'id',
            unique: true,
            primaryKey: true,
        },
        name: {
            type: Sequelize.STRING,
            field: 'name',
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
        paranoid: false,
        freezeTableName: true,
    },
);

module.exports = Admin;