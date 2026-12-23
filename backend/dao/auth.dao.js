const Student = require('../models/Student');
const Faculty = require('../models/Faculty');
const Admin = require('../models/Admin');
const Evaluator = require('../models/Evaluators')
const Token = require('../models/Token');

const findStudentById = async (id) => {
    const student = await Student.findOne({
        where: {
            id,
        },
        attributes: [
            'id',
            'first_name',
            'last_name',
            'email',
            'department_name',
            'password',
            'degree',
            'currentsemester'
        ]
    });
    return student;
};

const findEvaluatorById = async (id) => {
    const evaluator = await Evaluator.findOne({
        where: {
           evaluator_id :id,
        },
        attributes: [
            ['evaluator_id', 'id'],
            ['evaluator_name', 'name'],
            ['evaluator_email', 'email'],
            ['evaluator_password', 'password'],
            'exam_id',
            'department_name'
        ]
    }); 
    return evaluator;
}

const findFacultyById = async (id) => {
    const faculty = await Faculty.findOne({
        where: {
            id,
        },
        attributes: ['id', 'faculty_name', 'email', 'password', 'department_name'],
    });
    return faculty;
};

const findAdminById = async (id) => {
    const admin = await Admin.findOne({
        where: {
            id,
        },
        attributes: ['id', 'name', 'email', 'password', 'department_name'],
    });
    return admin;
};

const updateStudentPasswordById = async (id, password) => {
    const student = await Student.update(
        {
            password,
        },
        {
            where: {
                id: id,
            },
        },
    );
    return student;
};

const updateFacultyPasswordById = async (id, password) => {
    const faculty = await Faculty.update(
        {
            password,
        },
        {
            where: {
                id: id,
            },
        },
    );
    return faculty;
};
const removeTokenByUserId = async (id, role) => {
    if (role === 1) {
        const token = await Token.destroy({
            where: {
                student_id: id,
            },
        });
        return token;
    }
    else if (role === 2) {
        const token = await Token.destroy({
            where: {
                faculty_id: id,
            },
        });
        return token;
    }
    else if (role === 3) {
        const token = await Token.destroy({
            where: {
                admin_id: id,
            },
        });
        return token;
    }

};

const createTokenByUserId = async (id, token, role) => {
    if (role === 1) {
        const tokens = await Token.create({
            student_id: id,
            token,
        });
        return tokens;
    }
    else if (role === 2) {
        const tokens = await Token.create({
            faculty_id: id,
            token,
        });
        return tokens;
    }
    else if (role === 3) {
        const tokens = await Token.create({
            admin_id: id,
            token,
        });
        return tokens;
    }
};

const findTokenByToken = async (token) => {
    const findtoken = await Token.findOne({
        where: {
            token,
        },
        attributes: ['id', 'student_id', 'faculty_id', 'admin_id', 'token'],
    });
    return findtoken;
};

const updateAdminPasswordById = async (id, password) => {
    const admin = await Admin.update(
        {
            password,
        },
        {
            where: {
                id: id,
            },
        },
    );
    return admin;
};

module.exports = {
    findStudentById,
    findFacultyById,
    findAdminById,
    updateStudentPasswordById,
    updateFacultyPasswordById,
    updateAdminPasswordById,
    removeTokenByUserId,
    createTokenByUserId,
    findTokenByToken,
    findEvaluatorById
};