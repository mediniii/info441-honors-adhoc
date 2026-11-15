// how long the whole round trip took from browser side
let lastClientMs = 0
// the id of the record the server made for the request just sent
let lastRecordId = null

// wrapping fetch so each and every request the page makes gets timed here too
async function timedFetch(url, options){
    const started = performance.now()
    const response = await fetch(url, options)
    lastClientMs = Math.round((performance.now() - started) * 100) / 100
    // the server puts the record's id on the response
    lastRecordId = response.headers.get("X-Record-Id")
    return response
}


async function getPhotos(){
    let response = await timedFetch("/api/v1/photos")
    let photoData = await response.json()
    console.log(photoData)

    let htmlReturn = ""
    for(let i = 0; i < photoData.length; i++){
        const photo = photoData[i]
        htmlReturn += `<div class="photo">`
        htmlReturn += `<img src="${photo.url}">`
        htmlReturn += `<p>${photo.caption}</p>`
        htmlReturn += `<button onclick="deletePhoto('${photo._id}')">Delete</button>`
        htmlReturn += `</div>`
    }

    document.getElementById("results").innerHTML = htmlReturn
    showLastRecord()
}

async function createPhoto(){
    // get data from the html
    let url = document.getElementById("url_input").value
    let caption = document.getElementById("caption_input").value

    let myData = {
        "url": url,
        "caption": caption
    }

    console.log(myData)

    // send post request to server
    let response = await timedFetch("/api/v1/photos", {
        method: "POST",
        body: JSON.stringify(myData),
        headers: {
            'Content-Type': 'application/json'
        }
    })

    let result = await response.json()
    console.log(result)

    if(response.status == 201){
        document.getElementById("message").innerHTML = "photo added"
        document.getElementById("url_input").value = ""
        document.getElementById("caption_input").value = ""
    } else {
        document.getElementById("message").innerHTML = result.error
    }

    // getPhotos()
    showLastRecord()
}

async function deletePhoto(id){
    let response = await timedFetch(`/api/v1/photos/${id}`, {
        method: "DELETE"
    })

    let result = await response.json()
    console.log(result)

    if(response.status == 200){
        document.getElementById("message").innerHTML = "photo deleted"
    } else {
        document.getElementById("message").innerHTML = result.error
    }

    // getPhotos()
    showLastRecord()
}



// // remembers which record is already on screen, to tell a new one apart
// let shownRecordId = null

//  record is saved after the response has already gone out: may not be in db yet
// check a couple times
async function showLastRecord(){
    for(let i = 0; i < 10; i++){
        let response = await fetch("/api/v1/records")
        let records = await response.json()

        // // records come back newest first
        // if(records.length > 0 && records[0]._id != shownRecordId){
        //     shownRecordId = records[0]._id
        //     renderRecord(records[0])
        //     return
        // }

        // find own record, instead of assuming the newest one is the one.
        // the newest could be from an earlier visit if the one set isnt saved
        for(let j = 0; j < records.length; j++){
            if(records[j]._id == lastRecordId){
                renderRecord(records[j])
                return
            }
        }

        // wait 50 milisec and look again
        await new Promise(resolve => setTimeout(resolve, 50))
    }
}

function renderRecord(record){
    const difference = Math.round((lastClientMs - record.server_ms) * 100) / 100

    let htmlReturn = `<p>${record.method} ${record.path} - status ${record.status}</p>`
    htmlReturn += `<p>browser measured ${lastClientMs} ms, server measured ${record.server_ms} ms, difference ${difference} ms</p>`

    for(let i = 0; i < record.stages.length; i++){
        htmlReturn += `<div class="stage">${record.stages[i]}</div>`
    }

    document.getElementById("record").innerHTML = htmlReturn
}