const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Exam = sequelize.define(
     'exams',
     {
          exam_id: {
               type: Sequelize.STRING,
               field: 'exam_id',
               primaryKey: true,
          },
          exam_name: {
               type: Sequelize.STRING,
               field: 'exam_name',
          },
          noOfEvalCriteria: {
               type: Sequelize.INTEGER,
               field: 'noOfEvalCriteria',
          },
          department_name: {
               type: Sequelize.STRING,
               field: 'department_name',
          },
          degree : {
               type : Sequelize.STRING,
               field : 'degree'
          },
          semester_number : {
               type : Sequelize.INTEGER,
               field : 'semester_number'
          },
          release: {
               type: Sequelize.BOOLEAN,
               field: 'release',
               defaultValue: false,
          },
          status: {
               type: Sequelize.STRING,
               field: 'status',
               defaultValue: 'active',
          },
     },
     {
          timestamps: true,
          createdAt: 'created_at',
          updatedAt: 'updated_at',
          paranoid: false,
          freezeTableName: true,
          tableName: 'exams',
          underscored: true,
     },
);

Exam.sync()
     .catch((err) => console.log(`BTW, did you enter wrong database credentials? Error: ${err}`));

module.exports = Exam;