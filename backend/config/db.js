const Sequelize = require('sequelize');
require('dotenv').config();
const pg = require('pg');

const sequelize = new Sequelize(
    process.env.DATABASE_URL,
    {
        host: process.env.PGHOST,
        dialect: process.env.DIALECT,
        dialectModule: pg,
        logging: false,
        dialectOptions: JSON.parse(process.env.DIALECT_OPTIONS),
        pool: {
            max: 5,
            min: 0,
            idle: 10000,
        },
    },
);

sequelize
    .authenticate()
    .then(() => console.info(`${new Date()} Database Connection has been established successfully.`))
    .catch((err) => console.error(`${new Date()} Unable to connect to the database: ${err}`));

module.exports = sequelize;
