const Sequelize = require('sequelize');
const sequelize = require('../config/db');
const {EVALUATION_STATUS} = require('../utils/constant');
const department = require('./Department');
const { foreignKey } = require('inflection');

// Function to create a department-specific model
const createDepartmentModel = (departmentName) => {
     return sequelize.define(
          `student_score_${departmentName}`,
          {
               student_id: {
                    type: Sequelize.STRING,
                    field: 'student_id',
                    allowNull: false,
               },
               exam_id: {
                    type: Sequelize.STRING,
                    field: 'exam_id',
                    allowNull: false,
               },
               project_id: {
                    //add a refrence to the project table
                    type: Sequelize.STRING,
                    field: 'project_id',
                    allowNull: false,
               },
               evaluator_id: {
                    type: Sequelize.STRING,
                    field: 'evaluator_id',
               },
               evalcriteria: {
                    type: Sequelize.STRING,
                    field: 'evalcriteria',
               },
               marks: {
                    type: Sequelize.INTEGER,
                    field: 'marks',
               },
               comment: {
                    type: Sequelize.STRING(2000),
                    field: 'comment',
               },
               lock: {
                    type: Sequelize.BOOLEAN,
                    field: 'lock',
                    defaultValue: false,
               },
               present: {
                    type: Sequelize.BOOLEAN,
                    field: 'present',
                    defaultValue: true,
               },
               evaluated_by: {
                    type: Sequelize.STRING,
                    field: 'evaluated_by',
               },
          },
          {
               indexs: [
                    {
                         unique: true,
                         fields: ['exam_id', 'project_id', 'evaluator_id', 'evalcriteria'],
                    }
               ],
               // In the project table there is a project_id allocated to the multiple student if the any students project_id will update then the project_id in this table will also update for that student 
               timestamps: true,
               underscored: true,
               createdAt: 'created_at',
               updatedAt: 'updated_at',
               freezeTableName: true,
          }
     );
};

const department_name = []
let departmentModels = {};

const fetchDep = async () => {
     const departments = await department.findAll({
          attributes: ['name'],
     });
     department_name.push(...departments.map((dep) => dep.name));
     departmentModels = await department_name.reduce((models, departmentName) => {
          models[departmentName] = createDepartmentModel(departmentName);
          return models;
     }, {});
     return departmentModels;
}

// Sync all models
const syncAllDepartments = async () => {
     try {
          await fetchDep();
          await Promise.all(
               Object.values(departmentModels).map((model) => model.sync().catch((error) => console.error(error)))
          );
          console.log('All department tables created successfully.');
     } catch (error) {
          console.error('Error syncing department tables:', error);
     }
};

//Drop all the table which are created from the above function -- Use only for while development don't use in production
const dropAllDepartments = async () => {
     try {
          await fetchDep();
          await Promise.all(
               Object.values(departmentModels).map((model) => model.drop().catch((error) => console.error(error)))
          );
          console.log('All department tables dropped successfully.');
     } catch (error) {   
          console.error('Error dropping department tables:', error);
     }
};

// Sync tables on initialization
// syncAllDepartments();
// dropAllDepartments();

module.exports = {
     fetchDep,
};