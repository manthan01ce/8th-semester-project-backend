require('dotenv').config();
const bcrypt = require('bcryptjs');
const { ROLES } = require('../utils/constant');
const { generateToken } = require('../helper/generateToken');
const ejs = require('ejs');
const jwt = require('jsonwebtoken');
const path = require('path');
const { sendMail } = require('../helper/mail');
const {
    findStudentById,
    findFacultyById,
    findAdminById,
    findEvaluatorById,
    updateStudentPasswordById,
    updateFacultyPasswordById,
    updateAdminPasswordById,
    createTokenByUserId,
    findTokenByToken,
    removeTokenByUserId,
} = require('../dao/auth.dao');
const { verifyPassword, hashPassword } = require('../helper/passwordHasher');

exports.login = async (req, res) => {

    try {
        const { password } = req.body;
        let { id } = req.body;

        id = id.toUpperCase();
        let user, role;

        // Validate and identify user type based on the ID regex
        if (/^D?\d{2}[A-Za-z]{2,4}\d{3}$/.test(id)) {
            // Student login
            user = await findStudentById(id);
            role = ROLES.STUDENT;
        } else if (/^\d{1,4}$/.test(id)) {
            // Faculty login
            user = await findFacultyById(id);
            role = ROLES.FACULTY;
        } else if (/^([A-Za-z]{2,4})_ADMIN$/.test(id)) {
            // Admin login
            user = await findAdminById(id);
            role = ROLES.ADMIN;
        } else if (/^EV.*$/.test(id)) {
            // Evaluator login
            user = await findEvaluatorById(id);
            role = ROLES.EVALUATOR;
        } else {
            return res.status(403).json({
                success: false,
                statusCode: 403,
                message: 'Invalid Credentials'
            });
        }


        if (!user) {
            return res.status(403).json({
                success: false,
                statusCode: 403,
                message: 'User not Found'
            });
        }

        user = user.toJSON();    

        const isPasswordValid = await verifyPassword(user.password, password);

        if (!isPasswordValid) {
            return res.status(403).json(
                {
                    success: false,
                    statusCode: 403,
                    message: 'Invalid Password'
                }
            );
        }

        const data = {
            id: user.id,
            email: user.email,
            role,
            department_name: user.department_name
        };

        if (role === 1) {
            data.firstname = user.first_name
            data.lastname = user.last_name
        } else if (role === 2) {
            data.firstname = user.faculty_name
            data.lastname = ""
        } else if (role === 3) {
            data.firstname = user.name;
            data.lastname = ""
        } else if (role === 4) {
            data.firstname = user.name;
            data.lastname = ""
        }

        // Generate token
        let token = await generateToken(res, data);

        // Send response
        res.status(200).json({
            success: true,
            statusCode: 200,
            message: "Logged in successfully.",
            accessToken: token,
            data: data,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === 'production' ? null : error.stack
        });
    }
};

exports.changePassword = async (req, res) => {
    try {
        const {
            oldPassword,
            newPassword,
            confirmPassword,
        } = req.body;
        const role = req.role;
        const id = req.user.id;

        if (newPassword !== confirmPassword) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: 'New Password and Confirm Password do not match'
            });
        } else if (oldPassword === newPassword) {
            return res.status(200).json({
                success: false,
                statusCode: 400,
                message: 'New Password cannot be same as Old Password'
            });
        } else {

            switch (role) {
                case ROLES.STUDENT:
                    user = await findStudentById(id);
                    break;
                case ROLES.FACULTY:
                    user = await findFacultyById(id);
                    break;
                case ROLES.ADMIN:
                    user = await findAdminById(id);
                    break;
                default:
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: 'Invalid Role'
                    });
            }

            if (!user) {
                return res.status(200).json({
                    success: false,
                    statusCode: 403,
                    message: 'User not Found'
                });
            }

            const isPasswordValid = await verifyPassword(user.password, oldPassword);
            if (!isPasswordValid) {
                return res.status(200).json(
                    {
                        success: false,
                        statusCode: 403,
                        message: 'Invalid Old Password'
                    }
                );
            }

            const hashedPassword = await hashPassword(newPassword);

            switch (role) {
                case ROLES.STUDENT:
                    await updateStudentPasswordById(id, hashedPassword);
                    break;
                case ROLES.FACULTY:
                    await updateFacultyPasswordById(id, hashedPassword);
                    break;
                case ROLES.ADMIN:
                    await updateAdminPasswordById(id, hashedPassword);
                    break;
                default:
                    return res.status(200).json({
                        success: false,
                        statusCode: 400,
                        message: 'Invalid Role'
                    });
            }

            const data = {
                id: user.id,
                name: user.name,
                email: user.email,
                role,
                department_id: user.department_id
            };

            // Generate token
            const token = await generateToken(res, data);

            // Send response
            res.status(200).json({
                success: true,
                statusCode: 200,
                message: "Password changed successfully.",
                accessToken: token,
                data: data,
            });
        }
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
            stack: process.env.NODE_ENV === 'production' ? null : error.stack
        });
    }
};

exports.logout = async (req, res) => {
    try {
        res.cookie('token', '', {
            httpOnly: true,
            expires: new Date(0)
        });

        res.status(200).json({ message: 'Logout successful' });
    } catch (error) {
        res.status(500);
        throw new Error(error);
    }
};


exports.forgotPassword = async (req, res) => {
    try {
        let { id } = req.body;
        //convert in uppercase
        id = id.toUpperCase();
        let user, role;
        if (/^D?\d{2}[A-Za-z]{2,3}\d{3}$/.test(id)) {
            // Student login
            user = await findStudentById(id);
            role = ROLES.STUDENT;
        } else if (/^\d{1,4}$/.test(id)) {
            // Faculty login
            user = await findFacultyById(id);
            role = ROLES.FACULTY;
        } else if (/^([A-Za-z]{2,4})_ADMIN$/.test(id)) {
            // Admin login
            user = await findAdminById(id);
            role = ROLES.ADMIN;
        } else {
            return res.status(200).json({
                success: false,
                statusCode: 403,
                message: 'User not Found'
            });
        }

        if (!user) {
            return res.status(200).json({
                success: false,
                statusCode: 403,
                message: 'User not Found'
            });
        }

        const data = {
            id: user.id,
            name: user.name,
            email: user.email,
            role,
            department_id: user.department_id
        };

        // Generate token
        const token = await generateToken(res, data);
        await removeTokenByUserId(user.id, role);
        await createTokenByUserId(user.id, token, role);
        const link = `${process.env.FORGOT_PASSWORD_PORTAL_URL}?token=${token}`;

        const subject = '8th Semester Report | Reset Password';
        const logo = '';

        ejs.renderFile(
            path.join(__dirname, '../', 'helper/email_templates/forgot_password.ejs'),
            {
                name: user.name ? user.name : user.first_name,
                link: link,
                logo: logo,
            },
            function (err, data) {
                if (err) {
                    console.error(err);
                } else {
                    sendMail(user.email, subject, data);
                }
            }
        );

        res.status(200).json({
            success: true,
            statusCode: 200,
            message: 'Mail sent successfully',
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            statusCode: 500,
            message: error.message,
        });
    }
};

exports.resetPassword = async (req, res) => {
    const { password, password_confirmation } = req.body;
    const token = req.body.token;

    const tokenExists = await findTokenByToken(token);

    let payload;

    payload = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET_KEY);
    if (!tokenExists) {
        return res.status(200).json({
            success: false, 
            statusCode: 400,
            message: 'Invalid Token',
        });
    }

    if (password !== password_confirmation) {
        return res.status(200).json({
            success: false,
            statusCode: 400,
            message: 'Password and Confirm Password do not match',
        });
    }

    const hash = await hashPassword(password);

    switch (payload.role) {
        case ROLES.STUDENT:
            await updateStudentPasswordById(payload.id, hash);
            break;
        case ROLES.FACULTY:
            await updateFacultyPasswordById(payload.id, hash);
            break;
        case ROLES.ADMIN:
            await updateAdminPasswordById(payload.id, hash);
            break;
    }

    return res.status(200).json({
        success: true,
        statusCode: 200,
        message: 'Password reset successfully',
    });

};