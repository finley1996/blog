import { RequestHandler } from 'express'

export const requireAdmin: RequestHandler = (request, response, next) => {
  const expectedToken = process.env.ADMIN_TOKEN
  const authorization = request.header('authorization')
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : ''

  if (!expectedToken || token !== expectedToken) {
    response.status(401).json({ message: 'Unauthorized' })
    return
  }

  next()
}
