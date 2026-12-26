const router = require('express').Router();
const auth = require('../middleware/auth');
const limits = require('../middleware/limits');
const ctrl = require('../controllers/notificationController');

router.use(auth);
router.get('/', ctrl.status);
router.post('/phone', limits.send, ctrl.startPhone);
router.post('/phone/verify', limits.auth, ctrl.verifyPhone);
router.delete('/phone', ctrl.removePhone);
router.post('/test', limits.send, ctrl.test);

module.exports = router;
