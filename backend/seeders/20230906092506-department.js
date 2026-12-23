'use strict';

/** @type {import('sequelize-cli').Migration} */

const departmentsData = require('./data/department.data')

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.query('TRUNCATE TABLE departments RESTART IDENTITY CASCADE')
            .catch((err) => {
                console.error('Unable to Delete ', err.message);
            });

        await queryInterface.bulkInsert('departments', departmentsData, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('departments', null, {});
    }
};
