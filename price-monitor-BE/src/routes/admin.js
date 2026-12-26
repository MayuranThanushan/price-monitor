const router = require('express').Router();
const auth = require('../middleware/auth');
const requireAdmin = require('../middleware/requireAdmin');
const ctrl = require('../controllers/adminController');

router.use(auth, requireAdmin);
router.post('/users/reset', ctrl.resetUsers);
router.post('/scrape', ctrl.runScrape);
router.post('/email-test', ctrl.testEmail);
router.get('/email-verify', ctrl.verifyEmail);
router.get('/users', ctrl.listUsers);
router.put('/users/:id', ctrl.updateUser);
router.post('/users/:id/reset-password', ctrl.resetPassword);
router.delete('/users/:id', ctrl.deleteUser);
router.get('/alerts', ctrl.listAllAlerts);
router.post('/alerts/resend-latest', ctrl.resendLatestAlertEmail);
router.get('/offers', ctrl.listAllOffers);
router.post('/offers', ctrl.createOffer);
router.put('/offers/:id', ctrl.updateOffer);
router.delete('/offers/:id', ctrl.deleteOffer);
router.get('/bank-sources', ctrl.listBankSources);
router.post('/bank-sources/:id/run', ctrl.runBankSource);
router.get('/trackers', ctrl.listAllTrackers);
router.get('/endpoints', ctrl.listEndpoints);

module.exports = router;
