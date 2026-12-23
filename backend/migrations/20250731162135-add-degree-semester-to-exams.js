'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('exams', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('exams', 'semester_number', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('exams', 'degree');
    await queryInterface.removeColumn('exams', 'semester_number');
  }
};
