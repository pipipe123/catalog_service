const { Router } = require('express');
const requireAuth = require('../middlewares/requireAuth');
const watchlistController = require('../controllers/watchlistController');

const router = Router();

router.get('/', requireAuth, watchlistController.getAll);
router.post('/', requireAuth, watchlistController.add);
router.get('/check/:movie_id', requireAuth, watchlistController.check);
router.delete('/:movie_id', requireAuth, watchlistController.remove);

module.exports = router;
