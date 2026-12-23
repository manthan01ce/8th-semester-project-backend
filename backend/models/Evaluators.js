const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Evaluators = sequelize.define('evaluator', {
     evaluator_id: {
          type: Sequelize.STRING,
          field: 'evaluator_id',
          primaryKey: true,
     },
     evaluator_name: {
          type: Sequelize.STRING,
          field: 'evaluator_name',
          allowNull: false,
     },
     evaluator_email: {
          type: Sequelize.STRING,
          field: 'evaluator_email',
     },
     evaluator_password: {
          type: Sequelize.STRING,
          field: 'evaluator_password',
          allowNull: false,
     },
     exam_id: {
          type: Sequelize.STRING,
          field: 'exam_id',
          allowNull: false,
     },
     department_name: {
          type: Sequelize.STRING,
          field: 'department_name',
     }
}, {
     timestamps: true,
     createdAt: 'created_at',
     updatedAt: 'updated_at',
     paranoid: false,
     freezeTableName: true,
     tableName: 'evaluators',
     underscored: true,
});

Evaluators.sync()
     .catch((err) => console.log(`BTW, did you enter wrong database credentials? Error: ${err}`));

module.exports = Evaluators;