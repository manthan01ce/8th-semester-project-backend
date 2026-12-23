'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('projects', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('projects', 'semester_number', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('projects', 'degree');
    await queryInterface.removeColumn('projects', 'semester_number');
  }
};
