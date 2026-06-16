import { db, prepareDatabase } from './connection.js'

prepareDatabase()
db.close()
