'use strict';

/** @type {import('sequelize-cli').Migration} */

const institutesData = require('./data/institute.data')

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize.query('TRUNCATE TABLE institutes RESTART IDENTITY CASCADE')
            .catch((err) => {
                console.error('Unable to Delete ', err.message);
            });

        await queryInterface.bulkInsert('institutes', institutesData, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('institutes', null, {});
    }
};
