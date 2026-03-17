const { Router } = require('express');
const genreRoutes = require('./genres');
const movieRoutes = require('./movies');
const reviewRoutes = require('./reviews');
const watchlistRoutes = require('./watchlist');
const collectionRoutes = require('./collections');

const router = Router();

router.use('/genres', genreRoutes);
router.use('/movies', movieRoutes);
router.use('/reviews', reviewRoutes);
router.use('/watchlist', watchlistRoutes);
router.use('/collections', collectionRoutes);

router.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'catalog-service' });
});

module.exports = router;
