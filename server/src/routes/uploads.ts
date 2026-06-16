import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { requireAdmin } from '../middleware/requireAdmin.js'

const uploadDir = path.resolve(process.cwd(), 'uploads')
mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => {
    callback(null, uploadDir)
  },
  filename: (_request, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    callback(null, `${randomUUID()}${extension}`)
  },
})

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (_request, file, callback) => {
    if (!file.mimetype.startsWith('image/')) {
      callback(new Error('Only image files are allowed'))
      return
    }

    callback(null, true)
  },
})

export const uploadsRouter = Router()

uploadsRouter.use(requireAdmin)

uploadsRouter.post('/', upload.single('image'), (request, response) => {
  if (!request.file) {
    response.status(400).json({ message: 'No image uploaded' })
    return
  }

  response.status(201).json({
    url: `/uploads/${request.file.filename}`,
  })
})
