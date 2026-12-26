const router = require('express').Router();
const auth = require('../middleware/auth');
const limits = require('../middleware/limits');
const ctrl = require('../controllers/offerController');

router.use(auth);
router.get('/', ctrl.list);
router.get('/home', ctrl.home);
router.get('/merchants', ctrl.merchants);
router.get('/compare', ctrl.compare);
router.get('/calendar', ctrl.calendar);
router.get('/grouped', ctrl.listGroupedByShop);
router.get('/sources', ctrl.listSources);
router.post('/sources', ctrl.createSource);
router.put('/sources/:id', ctrl.updateSource);
router.post('/sources/:id/run', limits.send, ctrl.runSource);
router.delete('/sources/:id', ctrl.removeSource);
router.get('/:id', ctrl.detail);
router.post('/:id/save', ctrl.save);
router.delete('/:id/save', ctrl.unsave);

module.exports = router;
