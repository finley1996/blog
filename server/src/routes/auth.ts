import { Router } from 'express'
import { z } from 'zod'

export const authRouter = Router()

const loginSchema = z.object({
  password: z.string().min(1),
})

authRouter.post('/login', (request, response) => {
  const payload = loginSchema.parse(request.body)
  const adminPassword = process.env.ADMIN_PASSWORD
  const adminToken = process.env.ADMIN_TOKEN

  if (!adminPassword || !adminToken || payload.password !== adminPassword) {
    response.status(401).json({ message: 'Invalid password' })
    return
  }

  response.json({ token: adminToken })
})
