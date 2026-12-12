import mongoose from 'mongoose'
import dns from 'dns'

// some wifi networks can't look up Atlas's address.
// this makes Node ask Google's and Cloudflare's DNS servers instead
dns.setServers(['8.8.8.8', '1.1.1.1'])

// models will have my db collection connections
const models = {}

console.log("connecting to mongodb")

await mongoose.connect(process.env.MONGO_URL || "mongodb://localhost:27017/photoalbum")

console.log("successfully connected to mongodb!")

const photoSchema = new mongoose.Schema({
    url: String,
    caption: String,
    created_date: Date
})

models.Photo = mongoose.model('Photo', photoSchema)

// records of what the server did with each request
const recordSchema = new mongoose.Schema({
    method: String,
    path: String,
    status: Number,
    server_ms: Number,
    stages: [String],
    created_date: Date
})
models.Record = mongoose.model('Record', recordSchema)

console.log('mongoose models created')

export default models
