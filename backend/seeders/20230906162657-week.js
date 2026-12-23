"use strict";

/** @type {import('sequelize-cli').Migration} */

const weeksData = require("./data/week.data");

module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.sequelize
            .query("TRUNCATE TABLE weeks RESTART IDENTITY CASCADE")
            .catch((err) => {
                console.error("unable to delete ", err.message);
            });

        // await queryInterface.bulkInsert('weeks', weeksData, {})
        //     .catch((err) => {
        //         console.error('unable to insert ', err.message);
        //     });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("weeks", null, {}).catch((err) => {
            console.error("unable to delete ", err.message);
        });
    },
};

