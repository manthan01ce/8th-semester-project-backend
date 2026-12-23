const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Examdetails = sequelize.define(
  'examdetails',
  {
    id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    exam_id: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    project_id: {
      type: Sequelize.STRING,
      allowNull: false,
    },
    evaluator_id: {
      type: Sequelize.STRING,
      allowNull: true,
    },
    department_name: {
      type: Sequelize.STRING,
      allowNull: true,
    },
  },
  {
    indexes: [
      {
        unique: true,
        fields: ['exam_id', 'project_id'], // upsert on this combo
      },
    ],
    timestamps: true,
    underscored: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    freezeTableName: true,
  }
);

module.exports = Examdetails;
