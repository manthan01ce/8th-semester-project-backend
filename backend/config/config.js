require('dotenv').config();

module.exports = {
    development: {
        url: process.env.DATABASE_URL,
        dialect: process.env.DIALECT,
        dialectOptions: JSON.parse(process.env.DIALECT_OPTIONS),
    },
    test: {
        url: process.env.DATABASE_URL,
        dialect: process.env.DIALECT,
        dialectOptions: JSON.parse(process.env.DIALECT_OPTIONS),
    },
    production: {
        url: process.env.DATABASE_URL,
        dialect: process.env.DIALECT,
        dialectOptions: JSON.parse(process.env.DIALECT_OPTIONS),
    },
};
