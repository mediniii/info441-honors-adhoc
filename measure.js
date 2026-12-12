// sends the same request many times and reports the average and spread for both clocks
// run w node measure.js http://localhost:3000

// which server to measure. defaults to local
const BASE = process.argv[2] || "http://localhost:3000"

// how many requests to send
const N = 30

async function main(){
    let clientTimes = []
    let serverTimes = []

    for(let i = 0; i < N; i++){
        // client clock: start, send, wait for the full answer, stop
        const started = performance.now()
        const response = await fetch(BASE + "/api/v1/photos")
        await response.text()
        clientTimes.push(performance.now() - started)

        // server clock: find this request's own record by its id
        const recordId = response.headers.get("X-Record-Id")

        // the record is saved after the response goes out, so give it a moment
        await new Promise(resolve => setTimeout(resolve, 300))

        const recordsResponse = await fetch(BASE + "/api/v1/records")
        const records = await recordsResponse.json()

        for(let j = 0; j < records.length; j++){
            if(records[j]._id == recordId){
                serverTimes.push(records[j].server_ms)
            }
        }
    }

    report("client", clientTimes)
    report("server", serverTimes)
}

// average and stdev as the spread (the error bar)
function report(name, times){
    let sum = 0
    for(let i = 0; i < times.length; i++){
        sum += times[i]
    }
    const mean = sum / times.length

    let squares = 0
    for(let i = 0; i < times.length; i++){
        squares += (times[i] - mean) ** 2
    }
    const sd = Math.sqrt(squares / times.length)

    console.log(name + ": " + mean.toFixed(2) + " ± " + sd.toFixed(2) + " ms  (n=" + times.length + ")")
}

main()