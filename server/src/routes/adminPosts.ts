import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db/connection.js'
import { requireAdmin } from '../middleware/requireAdmin.js'
import { mapPost, postSelectSql, type PostRow } from './postMapper.js'

export const adminPostsRouter = Router()

adminPostsRouter.use(requireAdmin)

const postPayloadSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().min(1),
  content: z.string().min(1),
  coverImage: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'PUBLISHED']),
  categoryId: z.string().optional().nullable(),
  tagIds: z.array(z.string()).default([]),
})

function replacePostTags(postId: string, tagIds: string[]) {
  db.prepare('DELETE FROM post_tags WHERE post_id = ?').run(postId)

  const insertTag = db.prepare('INSERT INTO post_tags (post_id, tag_id) VALUES (?, ?)')
  for (const tagId of tagIds) {
    insertTag.run(postId, tagId)
  }
}

adminPostsRouter.get('/', (_request, response, next) => {
  try {
    const rows = db
      .prepare(
        `
        ${postSelectSql}
        ORDER BY posts.created_at DESC
      `,
      )
      .all() as PostRow[]

    response.json({ posts: rows.map(mapPost) })
  } catch (error) {
    next(error)
  }
})

adminPostsRouter.post('/', (request, response, next) => {
  try {
    const payload = postPayloadSchema.parse(request.body)
    const id = randomUUID()
    const publishedAt = payload.status === 'PUBLISHED' ? new Date().toISOString() : null

    db.prepare(
      `
      INSERT INTO posts (id, title, slug, excerpt, content, cover_image, status, published_at, category_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      id,
      payload.title,
      payload.slug,
      payload.excerpt,
      payload.content,
      payload.coverImage ?? null,
      payload.status,
      publishedAt,
      payload.categoryId ?? null,
    )

    replacePostTags(id, payload.tagIds)

    const row = db.prepare(`${postSelectSql} WHERE posts.id = ?`).get(id) as PostRow
    response.status(201).json({ post: mapPost(row) })
  } catch (error) {
    next(error)
  }
})

adminPostsRouter.put('/:id', (request, response, next) => {
  try {
    const payload = postPayloadSchema.parse(request.body)
    const existing = db
      .prepare('SELECT published_at AS publishedAt FROM posts WHERE id = ?')
      .get(request.params.id) as { publishedAt: string | null } | undefined

    if (!existing) {
      response.status(404).json({ message: 'Post not found' })
      return
    }

    const publishedAt =
      payload.status === 'PUBLISHED'
        ? existing.publishedAt ?? new Date().toISOString()
        : null

    db.prepare(
      `
      UPDATE posts
      SET
        title = ?,
        slug = ?,
        excerpt = ?,
        content = ?,
        cover_image = ?,
        status = ?,
        published_at = ?,
        category_id = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
    ).run(
      payload.title,
      payload.slug,
      payload.excerpt,
      payload.content,
      payload.coverImage ?? null,
      payload.status,
      publishedAt,
      payload.categoryId ?? null,
      request.params.id,
    )

    replacePostTags(request.params.id, payload.tagIds)

    const row = db.prepare(`${postSelectSql} WHERE posts.id = ?`).get(request.params.id) as PostRow
    response.json({ post: mapPost(row) })
  } catch (error) {
    next(error)
  }
})

adminPostsRouter.delete('/:id', (request, response, next) => {
  try {
    const result = db.prepare('DELETE FROM posts WHERE id = ?').run(request.params.id)

    if (result.changes === 0) {
      response.status(404).json({ message: 'Post not found' })
      return
    }

    response.status(204).end()
  } catch (error) {
    next(error)
  }
})
