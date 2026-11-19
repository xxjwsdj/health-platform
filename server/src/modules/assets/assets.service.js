'use strict';
const db = require('../../db');
const { badRequest } = require('../../utils/errors');
const { AI_MEDIA_LABEL } = require('../../utils/constants');

async function list(query = {}) {
  const where = {};
  if (['image', 'audio', 'video'].includes(query.type)) where.type = query.type;
  const { rows } = await db.list('assets', { where, order: { field: 'id', dir: 'asc' } });
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    type: r.type,
    url: r.url,
    prompt: r.prompt,
    tool: r.tool,
    seed: r.seed,
    license: r.license,
    aiLabel: r.aiLabel || AI_MEDIA_LABEL,
    sizeKb: r.sizeKb,
    createdAt: r.createdAt,
  }));
}

async function create(payload) {
  const name = String(payload.name || '').trim();
  const url = String(payload.url || '').trim();
  if (!name) throw badRequest('素材名称不能为空');
  if (!url) throw badRequest('素材地址不能为空');
  const type = ['image', 'audio', 'video'].includes(payload.type) ? payload.type : 'image';

  return db.create('assets', {
    name,
    type,
    url,
    prompt: String(payload.prompt || ''),
    tool: String(payload.tool || ''),
    seed: String(payload.seed || ''),
    license: String(payload.license || ''),
    aiLabel: String(payload.aiLabel || AI_MEDIA_LABEL),
    sizeKb: Number(payload.sizeKb) || 0,
  });
}

module.exports = { list, create };
