'use strict';

/** @type {import('sequelize-cli').Migration} */
const { hashPassword } = require('../helper/passwordHasher');
const adminsData = require('./data/admin.data')

module.exports = {
    async up(queryInterface, Sequelize) {
        // Do not clear tables when private seed records are absent.
        if (!adminsData.length) return;

        let password = await hashPassword('admin');
        //change admin password in data/admin.data.js for each object
        for (let i = 0; i < adminsData.length; i++) {
            adminsData[i].password = password;
        }
        await queryInterface.sequelize.query('TRUNCATE TABLE admins RESTART IDENTITY CASCADE')
            .catch((err) => {
                console.error('unable to delete ', err.message);
            });

        await queryInterface.bulkInsert('admins', adminsData, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete('admins', null, {});
    }
};
