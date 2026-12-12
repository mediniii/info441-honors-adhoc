import mongoose from 'mongoose';
import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import logger from 'morgan';
import cache from './cache.js';

import apiv1Router from './routes/api/v1/apiv1.js';

import models from './models.js';


import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

var app = express();

app.use(logger('dev'));


// record for all /api req
app.use('/api', (req, res, next) => {


    // request is also reading records
    // no need to create another record showing records were looked at
    if(req.path.startsWith('/v1/records')){
        next()
        return
    }

    //page needs to know which record belongs to the request it just made
    //the record doesnt exist yet when the response goes out so its id is made here and send it back on the response itself

    req.recordId = new mongoose.Types.ObjectId()
    res.set("X-Record-Id", req.recordId.toString())


    // when the request arrived. 
    // every stage is measured from here
    //express gives this req to middleware+handler after this so its added to
    req.record = []

    //the moment the request arrives
    //not clock time: its 'how long after arrival'
    req.recordStart = performance.now()


    // attached to the request so any later code can add a stage
    // without repeating the timing math
    //any later code can call req.addStage(blah)
    req.addStage = (text) => {
        //counts fractions of milisec
        const at = Math.round((performance.now() - req.recordStart) * 100) / 100
        req.record.push(at + " ms  " + text)
    }

    req.addStage("Request received: " + req.method + " " + req.originalUrl)

    //response event once sent
    // record closed
    //asynch.
    //finish fires once response has been sent so record is complete
    res.on('finish', async () => {
        req.addStage("Response sent: " + res.statusCode)

        try {
            const newRecord = new models.Record({
                // use the id the page was already told about
                _id: req.recordId,
                method: req.method,
                path: req.originalUrl,
                status: res.statusCode,
                server_ms: Math.round((performance.now() - req.recordStart) * 100) / 100,
                stages: req.record,
                created_date: new Date()
            })

            await newRecord.save()
        } catch(err) {
            //response was sent so error cant be sent back
            // moved on
            console.log("could not save the record", err)
        }
    })

    //next middleware
    next()
})


app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));


//

app.use((req, res, next) => {
    req.models = models;
    req.cache = cache;
    next();
});

app.use('/api/v1', apiv1Router);


// error handling middleware. 
// registered last, after everything it catches
//it only turns up in a record when somehting later actually threw error
//"error handler" -> 4 arguments

app.use((err, req, res, next) => {
    // static file requests have no record, so there is nothing to add to
    if(req.addStage){
        req.addStage("Error handler: caught " + err.name)
    }

    console.log(err)
    res.status(500).json({"status": "error", "error": `${err}`})
})

export default app;
