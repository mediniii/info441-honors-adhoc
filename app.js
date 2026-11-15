import express from 'express';
import path from 'path';
import cookieParser from 'cookie-parser';
import logger from 'morgan';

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
        // when the request arrived. 
    // every stage is measured from here
    //express gives this ereq to middlewre+handler after this so its added to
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
    res.on('finish', () => {
        req.addStage("Response sent: " + res.statusCode)
        console.log(req.record)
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
    next();
});

app.use('/api/v1', apiv1Router);

export default app;
