import express from 'express'
var router = express.Router()

router.get('/', (req, res) => {
    res.send("api v1 works")
})

// view the album
router.get('/photos', async (req, res) => {
    try {
        let allPhotos = await req.models.Photo.find()
        res.json(allPhotos)
    } catch(err) {
        console.log("Error connecting to db", err)
        res.status(500).json({"status": "error", "error": `${err}`})
    }
})

// add a photo
router.post('/photos', async (req, res) => {
    try {
        let url = req.body.url
        let caption = req.body.caption

        if(!caption){
            res.status(400).json({"status": "error", "error": "missing field: caption"})
            return
        }

        const newPhoto = new req.models.Photo({
            url: url,
            caption: caption,
            created_date: new Date()
        })

        await newPhoto.save()

        res.status(201).json({"status": "success", "photo": newPhoto})
    } catch(err) {
        console.log("Error connecting to db", err)
        res.status(500).json({"status": "error", "error": `${err}`})
    }
})

// delete a photo
router.delete('/photos/:id', async (req, res) => {
    try {
        let result = await req.models.Photo.deleteOne({_id: req.params.id})

        if(result.deletedCount == 0){
            res.status(404).json({"status": "error", "error": "no photo with that id"})
            return
        }

        res.json({"status": "success"})
    } catch(err) {
        console.log("Error connecting to db", err)
        res.status(500).json({"status": "error", "error": `${err}`})
    }
})

export default router
