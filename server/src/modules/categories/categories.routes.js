'use strict';
const express = require('express');
const ctrl = require('./categories.controller');
const { authenticate, requireRole } = require('../../middlewares/auth');
const { requireFields, parseId } = require('../../middlewares/validate');

const router = express.Router();
const manager = [authenticate, requireRole('admin', 'editor')];

router.get('/', ctrl.list);
router.post('/', ...manager, requireFields(['name', 'slug']), ctrl.create);
router.put('/:id', ...manager, parseId, ctrl.update);
router.delete('/:id', ...manager, parseId, ctrl.remove);

module.exports = router;
