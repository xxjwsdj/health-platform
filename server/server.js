'use strict';
/**
 * 服务入口：初始化数据层后启动 HTTP 服务。
 * 启动：npm start  ｜ 开发：npm run dev
 */
const app = require('./src/app');
const config = require('./src/config');
const db = require('./src/db');

async function bootstrap() {
  await db.init();
  const server = app.listen(config.port, () => {
    /* eslint-disable no-console */
    console.log('');
    console.log('  康知 HealthKnow · 医药健康科普平台 API');
    console.log(`  服务地址 : http://localhost:${config.port}`);
    console.log(`  接口前缀 : http://localhost:${config.port}/api/v1`);
    console.log(`  健康检查 : http://localhost:${config.port}/api/v1/health`);
    console.log(`  数据驱动 : ${config.db.driver}${config.db.driver === 'json' ? '（' + db.DATA_FILE + '）' : ''}`);
    console.log(`  运行环境 : ${config.env}`);
    console.log('');
  });

  const shutdown = (signal) => {
    console.log(`\n[HealthKnow] 收到 ${signal}，正在关闭服务…`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((e) => {
  console.error('[HealthKnow] 启动失败：', e);
  process.exit(1);
});
