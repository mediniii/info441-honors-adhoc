import mongoose from 'mongoose'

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

console.log('mongoose models created')

export default models
