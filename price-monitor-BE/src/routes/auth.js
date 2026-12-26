const router = require('express').Router();
const auth = require('../middleware/auth');
const limits = require('../middleware/limits');
const ctrl = require('../controllers/authController');

router.post('/register', limits.auth, ctrl.register);
router.post('/login', limits.auth, ctrl.login);
router.post('/forgot-password', limits.auth, ctrl.forgotPassword);
router.post('/reset-password', limits.auth, ctrl.resetPassword);
router.get('/me', auth, ctrl.me);
router.put('/update', auth, ctrl.update);
router.delete('/me', limits.auth, auth, ctrl.removeAccount);

module.exports = router;
