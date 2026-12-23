const express = require('express');

const {
    login,
    changePassword,
    forgotPassword,
    resetPassword,
} = require('../controllers/auth.controller');
const authenticate = require('../middleware/validateToken');

const router = express.Router();
router.get('/', (req, res) => {
    res.send('Auth route is working.');
});

router.post('/login', login);
router.post('/changePassword', authenticate, changePassword)
router.post('/forgotPassword', forgotPassword);
router.post('/resetPassword', resetPassword);


module.exports = router;
