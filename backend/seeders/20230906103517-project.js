"use strict";

/** @type {import('sequelize-cli').Migration} */

const projectsData = require("./data/project.data");

module.exports = {
    async up(queryInterface, Sequelize) {
        // Do not clear tables when private seed records are absent.
        if (!projectsData.length) return;
        await queryInterface.sequelize
            .query("TRUNCATE TABLE projects RESTART IDENTITY CASCADE")
            .catch((err) => {
                console.error("unable to delete ", err.message);
            });

        // await queryInterface.bulkInsert('projects', projectsData, {})
        //     .catch((err) => {
        //         console.error('unable to insert ', err.message);
        //     });
    },

    async down(queryInterface, Sequelize) {
        await queryInterface.bulkDelete("projects", null, {}).catch((err) => {
            console.error("unable to delete ", err.message);
        });
    },
};

