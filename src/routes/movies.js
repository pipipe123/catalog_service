const { Router } = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireAdmin = require('../middlewares/requireAdmin');
const movieController = require('../controllers/movieController');
const reviewController = require('../controllers/reviewController');

const router = Router();

// Movies
router.get('/', movieController.getAll);
router.post('/presign', requireAuth, requireAdmin, movieController.presign);
router.post('/', requireAuth, requireAdmin, movieController.create);
router.get('/:id', movieController.getById);
router.patch('/:id', requireAuth, requireAdmin, movieController.update);
router.delete('/:id', requireAuth, requireAdmin, movieController.remove);

// Reviews (nested under /movies/:id/reviews)
router.get('/:id/reviews', reviewController.getByMovie);
router.post('/:id/reviews', requireAuth, reviewController.upsert);

module.exports = router;
