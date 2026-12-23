"use strict";

/** @type {import('sequelize-cli').Migration} */

const studentsData = require("./data/student.data");
const { hashPassword } = require('../helper/passwordHasher');
module.exports = {
    async up(queryInterface, Sequelize) {
        // Do not clear tables when private seed records are absent.
        if (!studentsData.length) return;
        let password = await hashPassword('student');
        for (let i = 0; i < studentsData.length; i++) {
            studentsData[i].password = password;
        }
        await queryInterface.sequelize
            .query("TRUNCATE TABLE students RESTART IDENTITY CASCADE")
            .catch((err) => {
                console.error("unable to delete ", err.message);
            });

        // await queryInterface.bulkInsert('students', studentsData, {});
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("students", null, {});
    },
};

