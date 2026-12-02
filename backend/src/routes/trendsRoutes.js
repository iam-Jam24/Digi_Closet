const express = require('express');
const authenticate = require('../middleware/authMiddleware');
const { images, imagesBatch, news, status, refresh, attentionSeries } = require('../controllers/trendsController');

const router = express.Router();

router.use(authenticate);
router.get('/images', images);
router.get('/images/batch', imagesBatch);
router.get('/news', news);
router.get('/attention', attentionSeries);
router.get('/status', status);
router.post('/refresh', refresh);

module.exports = router;
