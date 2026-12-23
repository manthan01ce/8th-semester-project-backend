'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('project_request_table', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('project_request_table', 'semester_number', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('project_request_table', 'degree');
    await queryInterface.removeColumn('project_request_table', 'semester_number');
  }
};
