'use strict';
const express = require('express');
const ctrl = require('./stats.controller');
const { authenticate, requireRole } = require('../../middlewares/auth');

const router = express.Router();

router.get('/overview', authenticate, requireRole('admin', 'editor'), ctrl.overview);

module.exports = router;
