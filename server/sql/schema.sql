-- ============================================================
-- 康知 HealthKnow · 医药健康科普平台 数据库建表脚本 (MySQL 8.0)
-- 对应《需求与设计说明书》ER 图 与 docs/00-系统契约.md
-- 执行：mysql -u root -p < server/sql/schema.sql
-- 说明：后端默认使用零依赖 JSON 驱动以便开箱运行；
--       配置 DB_DRIVER=mysql 与 .env 后即切换到本脚本所定义的结构。
-- ============================================================

CREATE DATABASE IF NOT EXISTS health_know
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE health_know;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- 1. 用户表
-- ------------------------------------------------------------
DROP TABLE IF EXISTS `favorites`;
DROP TABLE IF EXISTS `questions`;
DROP TABLE IF EXISTS `articles`;
DROP TABLE IF EXISTS `assets`;
DROP TABLE IF EXISTS `categories`;
DROP TABLE IF EXISTS `users`;

CREATE TABLE `users` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '主键',
  `username`      VARCHAR(64)  NOT NULL COMMENT '登录名',
  `password_hash` VARCHAR(255) NOT NULL COMMENT 'bcrypt 哈希，禁止外传',
  `nickname`      VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '昵称',
  `role`          ENUM('admin','editor','user') NOT NULL DEFAULT 'user' COMMENT '角色',
  `phone`         VARCHAR(20)  DEFAULT NULL COMMENT '手机号，返回时脱敏',
  `avatar`        VARCHAR(255) DEFAULT NULL COMMENT '头像 URL',
  `status`        TINYINT      NOT NULL DEFAULT 1 COMMENT '1 启用 / 0 禁用',
  `created_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_username` (`username`),
  KEY `idx_role_status` (`role`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ------------------------------------------------------------
-- 2. 科普分类
-- ------------------------------------------------------------
CREATE TABLE `categories` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`        VARCHAR(64)  NOT NULL COMMENT '分类名',
  `slug`        VARCHAR(64)  NOT NULL COMMENT '英文标识',
  `icon`        VARCHAR(64)  NOT NULL DEFAULT '📚' COMMENT '图标',
  `description` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '描述',
  `sort_order`  INT          NOT NULL DEFAULT 0 COMMENT '排序，越小越靠前',
  `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_name` (`name`),
  UNIQUE KEY `uk_slug` (`slug`),
  KEY `idx_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科普分类';

-- ------------------------------------------------------------
-- 3. 科普文章
-- ------------------------------------------------------------
CREATE TABLE `articles` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title`           VARCHAR(200) NOT NULL COMMENT '标题',
  `summary`         VARCHAR(500) NOT NULL DEFAULT '' COMMENT '摘要',
  `content`         TEXT         NOT NULL COMMENT '正文 Markdown',
  `cover`           VARCHAR(255) DEFAULT NULL COMMENT '封面图 URL',
  `category_id`     INT UNSIGNED NOT NULL COMMENT '分类 ID',
  `author_id`       INT UNSIGNED NOT NULL COMMENT '作者 ID',
  `tags`            VARCHAR(255) NOT NULL DEFAULT '' COMMENT '标签，逗号分隔',
  `source`          VARCHAR(255) NOT NULL DEFAULT '' COMMENT '内容来源 / 参考文献',
  `status`          ENUM('draft','published','offline') NOT NULL DEFAULT 'draft',
  `view_count`      INT UNSIGNED NOT NULL DEFAULT 0,
  `favorite_count`  INT UNSIGNED NOT NULL DEFAULT 0,
  `is_ai_cover`     TINYINT      NOT NULL DEFAULT 0 COMMENT '封面是否 AIGC 生成',
  `ai_disclaimer`   VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'AI 素材可见标识',
  `review_note`     VARCHAR(255) NOT NULL DEFAULT '本文经内容审核，仅供健康科普，不构成诊疗建议' COMMENT '医学审核备注',
  `published_at`    DATETIME     DEFAULT NULL,
  `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_category` (`category_id`),
  KEY `idx_status` (`status`),
  KEY `idx_published` (`published_at`),
  FULLTEXT KEY `ft_title_summary` (`title`, `summary`),
  CONSTRAINT `fk_article_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_article_author`   FOREIGN KEY (`author_id`)   REFERENCES `users` (`id`)      ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科普文章';

-- ------------------------------------------------------------
-- 4. 健康问答
-- ------------------------------------------------------------
CREATE TABLE `questions` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`      INT UNSIGNED NOT NULL,
  `title`        VARCHAR(200) NOT NULL,
  `content`      TEXT         NOT NULL,
  `category_id`  INT UNSIGNED DEFAULT NULL,
  `answer`       TEXT         DEFAULT NULL COMMENT '管理员回复',
  `answerer_id`  INT UNSIGNED DEFAULT NULL,
  `status`       ENUM('pending','answered','rejected') NOT NULL DEFAULT 'pending',
  `created_at`   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `answered_at`  DATETIME     DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_status` (`status`),
  KEY `idx_user` (`user_id`),
  CONSTRAINT `fk_question_user`     FOREIGN KEY (`user_id`)      REFERENCES `users` (`id`)      ON DELETE CASCADE,
  CONSTRAINT `fk_question_category` FOREIGN KEY (`category_id`)  REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_question_answerer` FOREIGN KEY (`answerer_id`)  REFERENCES `users` (`id`)      ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='健康问答';

-- ------------------------------------------------------------
-- 5. 收藏
-- ------------------------------------------------------------
CREATE TABLE `favorites` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  `article_id` INT UNSIGNED NOT NULL,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_user_article` (`user_id`, `article_id`),
  KEY `idx_article` (`article_id`),
  CONSTRAINT `fk_fav_user`    FOREIGN KEY (`user_id`)    REFERENCES `users` (`id`)    ON DELETE CASCADE,
  CONSTRAINT `fk_fav_article` FOREIGN KEY (`article_id`) REFERENCES `articles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='收藏';

-- ------------------------------------------------------------
-- 6. AIGC 素材登记
-- ------------------------------------------------------------
CREATE TABLE `assets` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(128) NOT NULL,
  `type`       ENUM('image','audio','video') NOT NULL DEFAULT 'image',
  `url`        VARCHAR(255) NOT NULL,
  `prompt`     TEXT         COMMENT '生成提示词',
  `tool`       VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '生成工具',
  `seed`       VARCHAR(64)  NOT NULL DEFAULT '' COMMENT '种子值',
  `license`    VARCHAR(128) NOT NULL DEFAULT '' COMMENT '授权说明',
  `ai_label`   VARCHAR(128) NOT NULL DEFAULT 'AI 生成' COMMENT '页面可见标识',
  `size_kb`    INT          NOT NULL DEFAULT 0,
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='AIGC 素材登记';

SET FOREIGN_KEY_CHECKS = 1;

-- ------------------------------------------------------------
-- 初始数据（密码统一为 Admin@123 / Editor@123 / User@123 的 bcrypt 哈希，
--           由 server/src/db/seed.js 在 JSON 驱动下生成，此处仅占位说明）
-- ------------------------------------------------------------
INSERT INTO `categories` (`name`, `slug`, `icon`, `description`, `sort_order`) VALUES
  ('慢病管理',   'chronic',      '🩺', '高血压、糖尿病等慢性病的日常管理与监测', 1),
  ('合理用药',   'medication',   '💊', '读懂药品说明书，避免常见用药误区',       2),
  ('营养膳食',   'nutrition',    '🥗', '均衡膳食与不同人群的营养建议',           3),
  ('心理健康',   'mental',       '🧠', '情绪识别、压力管理与睡眠改善',           4),
  ('妇幼保健',   'maternal',     '🤱', '孕产期与儿童成长的健康知识',             5),
  ('急救常识',   'firstaid',     '🚑', '家庭常见意外的正确处置方式',             6);

-- 视图：管理端看板分类分布统计
CREATE OR REPLACE VIEW `v_category_article_count` AS
SELECT c.id AS category_id, c.name AS category_name,
       COUNT(a.id) AS article_count
FROM `categories` c
LEFT JOIN `articles` a ON a.category_id = c.id AND a.status = 'published'
GROUP BY c.id, c.name;
