const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const { STATUS } = require('../utils/constant');
const Token = sequelize.define(
    'tokens',
    {
        id: {
            type: Sequelize.INTEGER,
            field: 'id',
            unique: true,
            primaryKey: true,
            autoIncrement: true,
        },
        student_id: {
            type: Sequelize.STRING,
            field: 'student_id',
            
          },
          faculty_id: {
            type: Sequelize.STRING,
            field: 'faculty_id',
          },
          admin_id: {
            type: Sequelize.STRING,
            field: 'admin_id',
          },
        token: {
            type: Sequelize.STRING(500),
            field: 'token',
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

module.exports = Token;
