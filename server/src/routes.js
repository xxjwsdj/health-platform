'use strict';
/**
 * API 路由汇总（统一前缀 /api/v1，见 src/app.js）
 */
const express = require('express');

const router = express.Router();
const pkg = require('../package.json');

router.get('/health', (req, res) => {
  res.json({
    code: 0,
    message: 'ok',
    data: {
      status: 'ok',
      name: pkg.name,
      version: pkg.version,
      time: new Date().toISOString(),
    },
  });
});

router.use('/auth', require('./modules/auth/auth.routes'));
router.use('/articles', require('./modules/articles/articles.routes'));
router.use('/categories', require('./modules/categories/categories.routes'));
router.use('/questions', require('./modules/questions/questions.routes'));
router.use('/favorites', require('./modules/favorites/favorites.routes'));
router.use('/assets', require('./modules/assets/assets.routes'));
router.use('/stats', require('./modules/stats/stats.routes'));
router.use('/users', require('./modules/users/users.routes'));

module.exports = router;
