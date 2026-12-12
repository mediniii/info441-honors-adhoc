# Paper Trail MVP

A shared photo album with a layer underneath it that records what the server did with each request, and shows it on the page.

Ad hoc Departmental Honors project, INFO 441, Autumn 2026. Supervised by Professor Alessia Fitz Gibbon.

**Live:** https://info441-honors-adhoc.onrender.com  
**Repo:** https://github.com/mediniii/info441-honors-adhoc

## How the recording works

The album does three things: view, add a photo by URL with a caption, delete one.

The recording happens in `app.js`, in a middleware mounted on `/api` so loading the page, CSS and JavaScript doesn't create records. It attaches `req.record`, an empty list of stages, and `req.addStage`, a function that appends to it with the time since the request arrived. Express hands the same request object to everything later, so any later middleware or handler can call `req.addStage` without being passed anything.

The record is closed and saved on the response's `finish` event, after the response has already gone out.

There are two ordering rules to decide whether the record is complete. The recording middleware is registered first, because anything above it has already run by the time it starts. The error handler is registered last, after everything it catches.

Records go to a `records` collection in MongoDB and come back to the page through `GET /api/v1/records`. Each response carries an `X-Record-Id` header so the page finds its own record instead of assuming the newest one is its.

## The two clocks

Every request is timed twice. `timedFetch` in `public/javascripts/index.js` measures the round trip from the browser's side. The middleware in `app.js` measures arrival to response on the server. Both use `performance.now()`. The difference between them is everything the server cannot see: the request travelling out, the response coming back, and the browser's own extra time.

## Requests that fail

Three requests fail at different points.

A photo with no caption is rejected by validation middleware, so the route handler and database never appear in the record. 400.

Deleting a photo that does not exist reaches the database and matches nothing. 404.

Deleting with an id the database cannot read makes it throw. An "Error handler" stage appears that no successful request has, and there is no database stage because the query never ran. 500.

## What the measurements showed

I wrote `measure.js` to send the same request 30 times and give the average ± standard deviation for both clocks. `node measure.js` runs it locally, `node measure.js <url>` runs it on the deployed site.

| Condition | Client (ms) | Server (ms) |
| --- | --- | --- |
| Local, 5 separate runs | 49–56 | 46–54 |
| Local, CPU loop running | 56.12 ± 19.78 | 52.94 ± 9.34 |
| Local, two scripts at once | 63.63 ± 10.66 / 60.63 ± 13.45 | 60.59 ± 8.79 / 57.52 ± 12.41 |
| Local, with caching | 8.47 ± 28.83 | 4.39 ± 17.05 |
| Deployed, run 1 | 217.00 ± 218.13 | 5.19 ± 9.74 |
| Deployed, run 2 | 162.64 ± 84.10 | 2.88 ± 0.29 |

I ran it locally five times and the server average stayed between 46 and 54 ms, so the numbers are pretty reproducible.

Running a CPU loop in another terminal didn't change anything I could measure. My guess is the loop only takes one core, and locally most of the time is the trip to Atlas anyway.

Running two scripts at once made the server about 8 ms slower, in both runs.

Caching took the server from around 50 ms to 4. The spread looks big because the first request missed the cache and went to the database, and the other 29 took about 1 ms each.

Deployed, the server was 3 to 5 ms and barely moved, while the client was 160 to 220 ms and moved a lot. The server is right next to the database there, so the slow part, and the part that varies, is the network between my browser and the server. The server can't see any of that.

## Caching

I used the same setup as lecture 15, an `lru-cache` in front of `GET /photos`. The record says "Cache hit: database skipped" or "Cache miss" and then the database stage. Adding or deleting a photo clears the cache so the album doesn't go stale.
## Known limitations

- No login, so no concept of who owns a photo.

- Photos are added by URL rather than uploaded.

- Database stages are after each `await`. A query added later wouldn't be recorded without a new line. Next step is Mongoose hooks that time every query automatically.

- The deployed app and local development share one database.

## Next steps
- Mongoose hooks, so database calls get timed automatically instead of me adding a line after each one
- Running MongoDB locally (Community Server and Compass) to compare against Atlas
- Deploying to a different region
- Changing the database directly, outside Express, while measuring