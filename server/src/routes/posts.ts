import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db/connection.js'
import { mapPost, postSelectSql, type PostRow } from './postMapper.js'

export const postsRouter = Router()

const postCreateSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().min(1),
  content: z.string().min(1),
  categoryId: z.string().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
})

postsRouter.get('/', (_request, response, next) => {
  try {
    const rows = db
      .prepare(
        `
        ${postSelectSql}
        WHERE posts.status = 'PUBLISHED'
        ORDER BY posts.published_at DESC
      `,
      )
      .all() as PostRow[]

    response.json({ posts: rows.map(mapPost) })
  } catch (error) {
    next(error)
  }
})

postsRouter.get('/:slug', (request, response, next) => {
  try {
    const row = db
      .prepare(
        `
        ${postSelectSql}
        WHERE posts.slug = ? AND posts.status = 'PUBLISHED'
      `,
      )
      .get(request.params.slug) as PostRow | undefined

    if (!row) {
      response.status(404).json({ message: 'Post not found' })
      return
    }

    response.json({ post: mapPost(row) })
  } catch (error) {
    next(error)
  }
})

postsRouter.post('/', (request, response, next) => {
  try {
    const payload = postCreateSchema.parse(request.body)
    const id = randomUUID()
    const publishedAt = payload.status === 'PUBLISHED' ? new Date().toISOString() : null

    db.prepare(
      `
      INSERT INTO posts (id, title, slug, excerpt, content, status, published_at, category_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
    ).run(
      id,
      payload.title,
      payload.slug,
      payload.excerpt,
      payload.content,
      payload.status,
      publishedAt,
      payload.categoryId ?? null,
    )

    const row = db
      .prepare(`${postSelectSql} WHERE posts.id = ?`)
      .get(id) as PostRow | undefined

    response.status(201).json({ post: row ? mapPost(row) : null })
  } catch (error) {
    next(error)
  }
})
