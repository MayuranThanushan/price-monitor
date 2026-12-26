const router = require('express').Router();
const ctrl = require('../controllers/shopController');

router.use(require('../middleware/auth'));
router.get('/', ctrl.list);
router.post('/', ctrl.add);
router.delete('/:key', ctrl.remove);

module.exports = router;
