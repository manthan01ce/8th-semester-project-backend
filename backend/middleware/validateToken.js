const jwt = require('jsonwebtoken');
const { messages } = require('../utils/messages');
const { statusCodes } = require('../utils/statusCodes');
const {
    findStudentById,
    findFacultyById,
    findAdminById,
    findEvaluatorById
} = require('../dao/auth.dao');
const { sendMessage } = require('../helper/helpers');
const { ROLES: {
    STUDENT,
    FACULTY,
    ADMIN,
    EVALUATOR
} } = require('../utils/constant');

const authenticate = async (req, res, next) => {
    try {
        let token;
        if (
            req.headers.authorization
            && req.headers.authorization.startsWith('Bearer')
        ) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            throw new Error(messages.USER_NOT_LOGIN);
        }

        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET_KEY);

        let user;
        if (decoded.role === STUDENT) {
            user = await findStudentById(decoded.id);
        } else if (decoded.role === FACULTY) {
            user = await findFacultyById(decoded.id);
        } else if (decoded.role === ADMIN) {
            user = await findAdminById(decoded.id);
        } else if (decoded.role === EVALUATOR) {
            user = await findEvaluatorById(decoded.id);
        }
        
        user = user.toJSON();
        
        if (!user) {
            throw new Error(messages.USER_NOT_LOGIN);
        }

        req.user = user;
        req.role = decoded.role;
        req.department_name = decoded.department_name
        req.token = token;        
        next();
    } catch (err) {
        return res.status(200).json({
            success: false,
            statusCode: 403,
            message: 'Unauthorized Access.',
        })
    }
};


module.exports = authenticate;