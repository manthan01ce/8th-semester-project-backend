'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.addColumn('reports', 'degree', {
      type: Sequelize.STRING,
      allowNull: true,
    });
    await queryInterface.addColumn('reports', 'semester_number', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('weeks', 'degree');
    await queryInterface.removeColumn('weeks', 'semester_number');
  }
};
