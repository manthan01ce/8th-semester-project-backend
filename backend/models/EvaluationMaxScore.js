const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const EvaluationMaxScore = sequelize.define(
     'evaluationmaxscore',
     {
           id: {
      type: Sequelize.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
          exam_id: {
               type: Sequelize.STRING,
               field: 'exam_id',
               required: true,
          },
          EvalCriteria: {
               type: Sequelize.STRING,
               field: 'EvalCriteria',
               required: true,
          },
          MaxMarks: {
               type: Sequelize.INTEGER,
               field: 'MaxMarks',
               required: true,
          },
     },
     {
          timestamps: true,
          createdAt: 'created_at',
          updatedAt: 'updated_at',
          paranoid: false,    
          freezeTableName: true,
          tableName: 'evaluationmaxscore',
          underscored: true,
     },
);

EvaluationMaxScore.sync()
     .catch((err) => console.log(`BTW, did you enter wrong database credentials? Error: ${err}`));

module.exports = EvaluationMaxScore;