import cors from 'cors'
import 'dotenv/config'
import express, { ErrorRequestHandler } from 'express'
import morgan from 'morgan'
import { ZodError } from 'zod'
import { adminPostsRouter } from './routes/adminPosts.js'
import { authRouter } from './routes/auth.js'
import { postsRouter } from './routes/posts.js'
import { taxonomiesRouter } from './routes/taxonomies.js'
import { uploadsRouter } from './routes/uploads.js'

const app = express()
const port = Number(process.env.PORT ?? 4000)
const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173'

app.use(cors({ origin: clientOrigin }))
app.use(express.json())
app.use(morgan('dev'))
app.use('/uploads', express.static('uploads'))

app.get('/api/health', (_request, response) => {
  response.json({ ok: true })
})

app.use('/api/auth', authRouter)
app.use('/api/admin/posts', adminPostsRouter)
app.use('/api/admin/uploads', uploadsRouter)
app.use('/api/taxonomies', taxonomiesRouter)
app.use('/api/posts', postsRouter)

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof ZodError) {
    response.status(400).json({ message: 'Invalid request body', issues: error.issues })
    return
  }

  console.error(error)
  response.status(500).json({ message: 'Internal server error' })
}

app.use(errorHandler)

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`)
})
