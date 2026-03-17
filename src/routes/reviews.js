const { Router } = require('express');
const requireAuth = require('../middlewares/requireAuth');
const reviewController = require('../controllers/reviewController');

const router = Router();

router.delete('/:id', requireAuth, reviewController.remove);

module.exports = router;
