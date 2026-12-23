const Sequelize = require('sequelize');
const sequelize = require('../config/db');

const Semester = sequelize.define(
     'semesters',
     {
          id: {
                               type: Sequelize.INTEGER,
                               autoIncrement: true,
                               primaryKey: true,
                             },
          department_name: {
               type: Sequelize.STRING,
               field: 'department_name',
               references: {
                    model: 'departments',
                    key: 'name',
               },
               foreignKey: true,
               onUpdate: 'CASCADE',
               onDelete: 'CASCADE'
          },
          degree: {
               type: Sequelize.STRING,
               field: 'degree',
          },
          semester_number: {
               type: Sequelize.INTEGER,
               field: 'semester_number',
          },
          project_id_format: {
               type: Sequelize.STRING,
               field: 'project_id_format',
          },
          faculty_id: {
               type: Sequelize.STRING,
               field: 'faculty_id',
               references: {
                    model: 'faculties',
                    key: 'id',
               },
               foreignKey: true,
               onUpdate: 'CASCADE',
               onDelete: 'CASCADE'
          }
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

// Semester.sync()
//      .then(() => {
//           console.log('Semester table created successfully');
//      })
//      .catch((error) => {
//           console.error('Error creating Semester table:', error);
//      });

module.exports = Semester;