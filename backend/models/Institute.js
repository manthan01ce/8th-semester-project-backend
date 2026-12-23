const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Institute = sequelize.define(
    'institutes',
    {
        name: {
            type: Sequelize.STRING,
            field: 'name',
            unique: true,
            primaryKey: true,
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

module.exports = Institute;