"use strict";

const facultyData = require('./data/faculty.data');
/** @type {import('sequelize-cli').Migration} */
const { hashPassword } = require('../helper/passwordHasher');
const facultiesData = require("./data/faculty.data");

module.exports = {
    async up(queryInterface, Sequelize) {
        // Do not clear tables when private seed records are absent.
        if (!facultyData.length) return;

        let password = await hashPassword('faculty');
        for (let i = 0; i < facultyData.length; i++) {
            facultiesData[i].password = password;
        }
        await queryInterface.sequelize
            .query("TRUNCATE TABLE faculties RESTART IDENTITY CASCADE")
            .catch((err) => {
                console.error("unable to delete ", err.message);
            });

        // await queryInterface.bulkInsert('faculties', facultiesData, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("faculties", null, {});
    },
};

