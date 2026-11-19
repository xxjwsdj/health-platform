'use strict';
const db = require('../../db');

const key = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

async function overview() {
  const [arts, cats, qs, favs, users] = await Promise.all([
    db.list('articles'),
    db.list('categories'),
    db.list('questions'),
    db.list('favorites'),
    db.list('users'),
  ]);

  const published = arts.rows.filter((a) => a.status === 'published');
  const totalViews = published.reduce((s, a) => s + (Number(a.viewCount) || 0), 0);
  const pending = qs.rows.filter((q) => q.status === 'pending');

  // 近 7 日趋势：按发布时间聚合「当日新增文章数」与「这些文章的累计阅读量」
  const today = new Date();
  const days = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push(key(d));
  }
  const trend = days.map((k) => {
    const dayArts = published.filter((a) => String(a.publishedAt || '').slice(0, 10) === k);
    return {
      date: k.slice(5),
      articles: dayArts.length,
      views: dayArts.reduce((s, a) => s + (Number(a.viewCount) || 0), 0),
    };
  });

  const distribution = cats.rows
    .map((c) => ({ name: c.name, value: published.filter((a) => a.categoryId === c.id).length }))
    .filter((x) => x.value > 0);

  const catName = {};
  cats.rows.forEach((c) => { catName[c.id] = c.name; });

  const latest = published
    .slice()
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      title: a.title,
      categoryName: catName[a.categoryId] || '未分类',
      viewCount: Number(a.viewCount) || 0,
      status: a.status,
      publishedAt: a.publishedAt,
    }));

  const pendingList = pending.slice(0, 5).map((q) => ({
    id: q.id,
    title: q.title,
    categoryName: catName[q.categoryId] || '未分类',
    createdAt: q.createdAt,
  }));

  return {
    cards: {
      articleTotal: arts.rows.length,
      publishedCount: published.length,
      draftCount: arts.rows.filter((a) => a.status === 'draft').length,
      categoryCount: cats.rows.length,
      questionTotal: qs.rows.length,
      pendingCount: pending.length,
      viewTotal: totalViews,
      favoriteTotal: favs.total,
      userTotal: users.total,
      aiAssetTotal: (await db.list('assets')).total,
    },
    trend,
    distribution,
    latest,
    pending: pendingList,
  };
}

module.exports = { overview };
