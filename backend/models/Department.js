const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const Admin = require('./Admin');
const Student = require('./Student');
const Faculty = require('./Faculty');
const Week = require('./Week');

const Department = sequelize.define(
    'departments',
    {
        name: {
            type: Sequelize.STRING,
            field: 'name',
            allowNull: false,
            unique: true,
            primaryKey: true,
        },
        institute_name: {
            type: Sequelize.STRING,
            field: 'institute_name',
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

module.exports = Department;
