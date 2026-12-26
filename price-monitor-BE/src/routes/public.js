const router = require('express').Router();
const limits = require('../middleware/limits');
const ctrl = require('../controllers/publicController');

router.use(limits.visitor);
router.get('/summary', ctrl.summary);
router.get('/merchants', ctrl.merchants);
router.post('/compare', ctrl.compare);

module.exports = router;
