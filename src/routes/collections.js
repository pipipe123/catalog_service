const { Router } = require('express');
const requireAuth = require('../middlewares/requireAuth');
const requireAdmin = require('../middlewares/requireAdmin');
const collectionController = require('../controllers/collectionController');

const router = Router();

router.get('/', collectionController.getAll);
router.post('/presign', requireAuth, requireAdmin, collectionController.presign);
router.post('/', requireAuth, requireAdmin, collectionController.create);
router.get('/:id', collectionController.getById);
router.patch('/:id', requireAuth, requireAdmin, collectionController.update);
router.delete('/:id', requireAuth, requireAdmin, collectionController.remove);
router.post('/:id/movies', requireAuth, requireAdmin, collectionController.addMovie);
router.patch('/:id/movies/reorder', requireAuth, requireAdmin, collectionController.reorderMovies);
router.delete('/:id/movies/:movie_id', requireAuth, requireAdmin, collectionController.removeMovie);

module.exports = router;
