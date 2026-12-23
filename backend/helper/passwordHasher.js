const argon2 = require('argon2');

exports.hashPassword = async (password) => {
    try {
        const hashedPassword = await argon2.hash(password);
        return hashedPassword;
    } catch (error) {
        console.error(error);
    }
    }
exports.verifyPassword = async (hashedPassword, password) => {
    try {
        const isPasswordCorrect = await argon2.verify(hashedPassword, password);
        return isPasswordCorrect;
    } catch (error) {
        console.error(error);
    }
}
