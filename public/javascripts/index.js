async function getPhotos(){
    let response = await fetch("/api/v1/photos")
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
    let response = await fetch("/api/v1/photos", {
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

    getPhotos()
}

async function deletePhoto(id){
    let response = await fetch(`/api/v1/photos/${id}`, {
        method: "DELETE"
    })

    let result = await response.json()
    console.log(result)

    if(response.status == 200){
        document.getElementById("message").innerHTML = "photo deleted"
    } else {
        document.getElementById("message").innerHTML = result.error
    }

    getPhotos()
}
