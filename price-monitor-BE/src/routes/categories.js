// Kept so older clients keep working. Trackers and categories are the same records.
const router = require('express').Router();
const auth = require('../middleware/auth');
const trackers = require('../controllers/trackerController');
const { stats } = require('../controllers/categoryController');

router.use(auth);
router.get('/', trackers.list);
router.get('/stats', stats);
router.post('/', trackers.create);
router.put('/:id', trackers.update);
router.delete('/:id', trackers.remove);

module.exports = router;
