import express from 'express'
var router = express.Router()

//reject pic with no caption
// own vlaidation instead of instead in the handler 
//request stops. before handler runs
// its own middleware instead of a check inside the handler, so the record
// shows the request stopping before the handler ever runs
function validatePhoto(req, res, next){
    if(!req.body.caption){
        req.addStage("Middleware: validate that missing field: caption")
        res.status(400).json({"status": "error", "error": "missing field: caption"})
        return
    }
    req.addStage("Middleware: validate caption ok")
    next()
}

router.get('/', (req, res) => {
    res.send("api v1 works")
})

// view the album
router.get('/photos', async (req, res, next) => {
    req.addStage("Route matched: GET /photos")

    try {
        // 1. are the photos in the cache?
        let allPhotos = req.cache.get('allPhotos')

        if(!allPhotos){
            req.addStage("Cache miss")

            // 2. if not, look them up in the database
            allPhotos = await req.models.Photo.find()
            req.addStage("Database: Photo.find returned " + allPhotos.length + " docs")

            // 3. keep a copy for next time
            req.cache.set('allPhotos', allPhotos)
        } else {
            req.addStage("Cache hit: database skipped")
        }

        res.json(allPhotos)
    } catch(err) {
        next(err)
    }
})

// add a photo
router.post('/photos', validatePhoto, async (req, res, next) => {

    req.addStage("Route matched: POST /photos")

    try {
        let url = req.body.url
        let caption = req.body.caption

        const newPhoto = new req.models.Photo({
            url: url,
            caption: caption,
            created_date: new Date()
        })
        
        await newPhoto.save()

        req.addStage("Database: Photo.save wrote 1 doc")

        res.status(201).json({"status": "success", "photo": newPhoto})
    } catch(err) {
        // hand to  error handler in app.js instead of here
        next(err)
    }
})

// delete a photo
router.delete('/photos/:id', async (req, res, next) => {

    req.addStage("Route matched: DELETE /photos/:id")

    try {
        let result = await req.models.Photo.deleteOne({_id: req.params.id})

        
        req.addStage("Database: Photo.deleteOne matched " + result.deletedCount)
        // the album changed, so the cached copy is out of date
        req.cache.delete('allPhotos')

        if(result.deletedCount == 0){
            res.status(404).json({"status": "error", "error": "no photo with that id"})
            return
        }

        res.json({"status": "success"})
    } catch(err) {
        // hand to  error handler in app.js instead of here
        next(err)
    }
})


// records of what the server did, newest first
router.get('/records', async (req, res) => {
    try {
        let records = await req.models.Record.find().sort({created_date: -1}).limit(10)
        res.json(records)
    } catch(err) {
        console.log("Error connecting to db", err)
        res.status(500).json({"status": "error", "error": `${err}`})
    }
})


export default router


