const {
    ROLES: {
        STUDENT,
        FACULTY,
        ADMIN,
        EVALUATOR
    },
} = require('../utils/constant');

const adminAuthorization = async (req, res, next) => {
    try {
        if (req.role === ADMIN) {
            next();
        } else {
            return res.status(401).json({
                success: false,
                statusCode: 401,
                message: 'Login as admin to access this route.',
            })
        }
    } catch (err) {
        return res.status(401).json({
            success: false,
            statusCode: 401,
            message: 'Unauthorized Access.',
        })
    }
};

const facultyAuthorization = async (req, res, next) => {
    try {
        if (req.role === FACULTY) {
            next();
        } else {
            return res.status(401).json({
                success: false,
                statusCode: 401,
                message: 'Login as faculty to access this route.',
            })
        }
    } catch (err) {
        return res.status(401).json({
            success: false,
            statusCode: 401,
            message: 'Unauthorized Access.',
        })
    }
};

const studentAuthorization = async (req, res, next) => {
    try {

        if (req.role === STUDENT) {
            next();
        } else {
            return res.status(401).json({
                success: false,
                statusCode: 401,
                message: 'Login as student to access this route.',
            })
        }
    } catch (err) {
        return res.status(401).json({
            success: false,
            statusCode: 401,
            message: 'Unauthorized Access.',
        })
    }
};

const evaluatorAuthorization = async (req, res, next) => {
    try {
        if (req.role === EVALUATOR) {
            next();
        } else {
            return res.status(401).json({
                success: false,
                statusCode: 401,
                message: 'Login as evaluator to access this route.',
            })
        }
    } catch (err) {
        return res.status(401).json({
            success: false,
            statusCode: 401,
            message: 'Unauthorized Access.',
        })
    }
};

module.exports = {
    adminAuthorization,
    facultyAuthorization,
    studentAuthorization,
    evaluatorAuthorization,
};
