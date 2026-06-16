import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { z } from 'zod'
import { db } from '../db/connection.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

export const taxonomiesRouter = Router()

const taxonomySchema = z.object({
  name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
})

function listTable(table: 'categories' | 'tags') {
  return db.prepare(`SELECT id, name, slug FROM ${table} ORDER BY name`).all()
}

function createItem(table: 'categories' | 'tags', body: unknown) {
  const payload = taxonomySchema.parse(body)
  const id = randomUUID()

  db.prepare(`INSERT INTO ${table} (id, name, slug) VALUES (?, ?, ?)`).run(
    id,
    payload.name,
    payload.slug,
  )

  return db.prepare(`SELECT id, name, slug FROM ${table} WHERE id = ?`).get(id)
}

function handleTaxonomyError(error: unknown, response: import('express').Response, next: import('express').NextFunction) {
  if (error instanceof Error && error.message.includes('UNIQUE constraint failed')) {
    response.status(409).json({ message: 'Name or slug already exists' })
    return
  }

  next(error)
}

taxonomiesRouter.get('/', (_request, response, next) => {
  try {
    response.json({
      categories: listTable('categories'),
      tags: listTable('tags'),
    })
  } catch (error) {
    next(error)
  }
})

taxonomiesRouter.post('/categories', requireAdmin, (request, response, next) => {
  try {
    response.status(201).json({ category: createItem('categories', request.body) })
  } catch (error) {
    handleTaxonomyError(error, response, next)
  }
})

taxonomiesRouter.post('/tags', requireAdmin, (request, response, next) => {
  try {
    response.status(201).json({ tag: createItem('tags', request.body) })
  } catch (error) {
    handleTaxonomyError(error, response, next)
  }
})
