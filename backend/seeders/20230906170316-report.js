"use strict";

/** @type {import('sequelize-cli').Migration} */

const reportsData = require("./data/report.data");

module.exports = {
    async up(queryInterface, Sequelize) {
        // Do not clear tables when private seed records are absent.
        if (!reportsData.length) return;
        await queryInterface.sequelize
            .query("TRUNCATE TABLE reports RESTART IDENTITY CASCADE")
            .catch((err) => {
                console.error("unable to delete ", err.message);
            });

        // await queryInterface.bulkInsert('reports', reportsData, {})
        //     .catch((err) => {
        //         console.error('unable to insert ', err.message);
        //     });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("reports", null, {}).catch((err) => {
            console.error("unable to delete ", err.message);
        });
    },
};

