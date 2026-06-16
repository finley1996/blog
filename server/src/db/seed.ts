import { randomUUID } from 'node:crypto'
import { db } from './connection.js'

const category = db
  .prepare(
    `
    INSERT INTO categories (id, name, slug)
    VALUES (?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET name = excluded.name, updated_at = CURRENT_TIMESTAMP
    RETURNING id
  `,
  )
  .get(randomUUID(), '工程笔记', 'engineering') as { id: string }

const insertPost = db.prepare(`
  INSERT INTO posts (id, title, slug, excerpt, content, status, published_at, category_id)
  VALUES (?, ?, ?, ?, ?, 'PUBLISHED', ?, ?)
  ON CONFLICT(slug) DO UPDATE SET
    title = excluded.title,
    excerpt = excluded.excerpt,
    content = excluded.content,
    status = excluded.status,
    published_at = excluded.published_at,
    category_id = excluded.category_id,
    updated_at = CURRENT_TIMESTAMP
`)

insertPost.run(
  randomUUID(),
  '我的博客开始了',
  'hello-blog',
  '记录一次从零开始搭建个人博客系统的过程。',
  '这是第一篇文章。接下来可以继续加入 Markdown 编辑、登录后台、评论、订阅和全文搜索。',
  '2026-06-16T12:00:00.000Z',
  category.id,
)

insertPost.run(
  randomUUID(),
  '后端路线图',
  'backend-roadmap',
  '先把文章 API 和数据库跑通，再逐步增加认证、上传和管理后台。',
  '第一阶段使用 Express 和 SQLite。第二阶段可以切到 PostgreSQL，并加入 JWT 或 Session 登录。',
  '2026-06-16T12:30:00.000Z',
  category.id,
)

db.close()
