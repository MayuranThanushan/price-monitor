const router = require('express').Router();
const auth = require('../middleware/auth');
const ctrl = require('../controllers/cardController');

router.use(auth);
router.get('/catalog', ctrl.catalog);
router.get('/', ctrl.list);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
