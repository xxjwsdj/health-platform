<script>
export default {
  onLaunch() {
    console.log('[HealthKnow] 移动端启动')
  },
  onShow() {},
  onHide() {},
}
</script>

<style>
/* 全局样式与设计令牌（与 PC 端 .lingma/rules 保持一致） */
page {
  background-color: #f5f8f7;
  color: #1f2d2b;
  font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 28rpx;
  line-height: 1.6;
}

.hk-page {
  min-height: 100vh;
  padding-bottom: 140rpx;
  box-sizing: border-box;
}

.hk-card {
  background: #ffffff;
  border-radius: 24rpx;
  box-shadow: 0 8rpx 28rpx rgba(22, 121, 107, 0.07);
}

.hk-primary {
  color: #16796b;
}

.hk-bg-primary {
  background: #16796b;
}

/* AI 素材角标：合规要求，不得隐藏 */
.hk-ai-badge {
  position: absolute;
  right: 12rpx;
  bottom: 12rpx;
  background: rgba(22, 121, 107, 0.88);
  color: #ffffff;
  font-size: 20rpx;
  line-height: 1;
  padding: 6rpx 10rpx;
  border-radius: 8rpx;
  letter-spacing: 1rpx;
}

.hk-disclaimer {
  margin: 24rpx 0;
  padding: 20rpx 24rpx;
  font-size: 24rpx;
  line-height: 1.8;
  color: #8a6d3b;
  background: #fdf6e7;
  border: 1rpx solid #f3e2bd;
  border-left: 6rpx solid #e8833a;
  border-radius: 12rpx;
}

.hk-tag {
  display: inline-block;
  font-size: 22rpx;
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  background: #e6f4f1;
  color: #16796b;
  margin-right: 10rpx;
}

.hk-empty {
  padding: 100rpx 0;
  text-align: center;
  color: #9aa8a5;
  font-size: 26rpx;
}

/* 文字省略 */
.ellipsis-2 {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
</style>
