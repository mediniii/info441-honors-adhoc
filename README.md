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


## What the measurements showed

- **Database query:** 55–80 ms locally; 9.3 ms deployed.
- **Whole request (server side):** ~70 ms locally; 11.94 ms deployed.
- **Gap between the two clocks:** ~12 ms locally; 107 ms deployed.

The slow part changes. Locally the server is on my laptop and the database is in Oregon, so the distance is inside the request and the database is nearly all of it. Deployed, the server sits next to the database and the query falls to 9.3 ms, but the distance is now between the browser and the server instead, where the server can't see it.

A rejected request is the other comparison: 5.37 ms for a photo with no caption against 133 ms for one that succeeds, because it never reaches the database.

## Known limitations

- No login, so no concept of who owns a photo.

- Photos are added by URL rather than uploaded.

- Database stages are after each `await`. A query added later wouldn't be recorded without a new line. Next step is Mongoose hooks that time every query automatically.

- The deployed app and local development share one database.
