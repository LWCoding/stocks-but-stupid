const express = require("express")
const auth = require("../middleware/auth")
const schedule = require("node-schedule")
const store = require("../data/store")

const positiveTitleGenerator = ["Breaking news! Economy in the '<>' sector is booming!",
                                "Latest advancements in technology made in the '<>' sector; critics predict large increase in stocks.",
                                "Recent rise in purchases regarding '<>'! Professionals are left baffled!",
                                "Increase in productivity in '<>' mandatory to meet growing consumer demand!",
                                "Famous celebrity endorses specific '<>' brand; people are left wanting more!",
                                "'<>' suddenly becoming more optimal for solving new arising problems; sector estimated to explode!",
                                "Rapid financial increase in the '<>' sector-- researchers are still determining the cause!"]
const negativeTitleGenerator = ["Prices are clearly starting to suffer in the '<>' sector-- what can we do?",
                                "Overproduction in the '<>' sector leading to low consumer demand; stock prices falling!",
                                "'<>' starting to lower in intensity over the years. Will it be a future fad?",
                                "Surprising drop in demand regarding products in the '<>' sector! Researchers are stunned!",
                                "You won't believe this massive decline in the '<>' industry!",
                                "Stocks are dropping IMMENSELY in the '<>' sector! You won't believe your eyes when you look at the stats!",
                                "'<>' sector growth in neighboring countries leads to declining consumer demand in the area!"]

const categories = ["Advertising", "Agriculture", "Airlines", "Aluminum", "Athletics & Recreation", "Auto & Vehicle Manufacturers", "Biotech", "Chemicals", "China & Glassware", "Oil & Gas", "Broadcasters", "Casinos/Gambling", "Media Producers", "Publishing", "Sports & Theme Parks", "Toys & Video Games", "TV & Internet Providers", "Fashion & Luxury", "Financial Marketplaces", "Grocery/Big Box Retailers", "Homebuilders", "Building Materials", "Manufacturing", "Metals", "Property & Casualty", "Investment Brokerage", "Medical Devices & Equipment", "Banks", "Restaurants", "Business Software", "Cybersecurity Software", "Solar Power", "Water", "Waste Disposal"]

const recordStockChange = (stock) => {
    let curr = new Date(Date.now())
    let month = curr.getMonth() + 1
    let day = curr.getDate()
    let hours = curr.getHours()
    let minutes = curr.getMinutes()
    stock.changes.push({
        change: stock.lastChange,
        date: `(${month < 10 ? "0" : ""}${month}/${day < 10 ? "0" : ""}${day}) ${hours < 10 ? "0" : ""}${hours}:${minutes < 10 ? "0" : ""}${minutes}`
    })
    if (stock.changes.length > 8) {
        stock.changes.shift()
    }
}

const alterStocks = () => {
    store.stocks.forEach(stock => {
        if (stock.changes.length > 3) {
            let average = 0;
            for (let i = 1; i < 4; i++) {
                average += parseFloat(stock.changes[stock.changes.length - i].change)
            }
            average = (average / 3)
            let randomChance = Math.random()
            if (randomChance > 0.55) {
                average = parseFloat((average * (1 + (Math.random() > 0.5 ? 1 : -1) * Math.random() / 20) + (Math.random() - 0.5)).toFixed(2))
            } else if (randomChance > 0.35) {
                average -= 0.2 + Math.random() / 5 - 0.1
            } else if (randomChance > 0.2) {
                average /= 2
                if (average > 0) {
                    average -= 0.15 + Math.random() / 10 - 0.05
                } else {
                    average += 0.15 + Math.random() / 10 - 0.05
                }
            } else {
                average += 0.2 + Math.random() / 5 - 0.1
            }
            average = parseFloat(average)
            if (stock.eventRotations > 0) {
                --stock.eventRotations;
                average += parseFloat(stock.eventBoost) * (Math.random() + 0.5)
            }
            stock.lastChange = average
            stock.price = parseFloat((stock.price + (stock.price * (average / 100))).toFixed(2))
        } else {
            let change = 1 + (Math.random() > 0.5 ? 1 : -1) * Math.random() / 30
            stock.lastChange = parseFloat(((change - 1) * 100).toFixed(2))
            stock.price = parseFloat((stock.price * change).toFixed(2))
        }
        recordStockChange(stock)
    })
    store.users.forEach(user => {
        let worth = user.balance
        user.stocks.forEach(userStock => {
            const stock = store.stocks.find(s => s.code === userStock.stockCode)
            if (stock) {
                worth += stock.price * userStock.stockCount
            }
        })
        user.worth = parseFloat(worth.toFixed(2))
        if (worth > user.highestWorth) {
            user.highestWorth = parseFloat(worth.toFixed(2))
        }
    })
    if (store.users.length > 0) {
        store.saveUsers()
    }
}

const newsHeadline = () => {
    if (store.news.length > 8) {
        store.news.shift()
    }
    let affectAllCategories = (Math.random() > 0.9) ? true : false;
    let isPositive = (Math.random() > 0.5) ? true : false;
    let category = categories[Math.round(Math.random() * (categories.length - 1))]
    store.stocks.forEach(stock => {
        if (stock.category === category || affectAllCategories) {
            stock.eventRotations = Math.round(Math.random() * 4 + 2)
            stock.eventBoost = parseFloat(((isPositive ? 1 : -1) * (Math.random() / 4 + 0.2)).toFixed(2))
        }
    })
    let title = ""
    if (affectAllCategories) {
        title = (isPositive) ? "Investment in all sectors increasing rapidly after new economy supplements implemented by government!" : "Stock market crash currently affecting all sectors and industries! Citizens panic about financial issues!"
    } else {
        title = (isPositive) ? positiveTitleGenerator[Math.round(Math.random() * (positiveTitleGenerator.length - 1))].replace("<>", category) : negativeTitleGenerator[Math.round(Math.random() * (negativeTitleGenerator.length - 1))].replace("<>", category)
    }
    let curr = new Date(Date.now())
    store.news.push({
        id: store.generateId(),
        title,
        createdDate: `${curr.toDateString().substring(4)}, ${curr.getHours() < 10 ? "0" : ""}${curr.getHours()}:${curr.getMinutes() < 10 ? "0" : ""}${curr.getMinutes()}`
    })
}

schedule.scheduleJob("*/30 * * * *", function() {
    alterStocks()
})

schedule.scheduleJob("0 * * * *", function() {
    newsHeadline()
})

const stocksRouter = express.Router()

stocksRouter.post("/get-news", async (req, res) => {
    let allNews = [...store.news].reverse()
    allNews = allNews.map(news => {
        return {
            title: news.title,
            description: news.description,
            date: news.createdDate
        }
    })
    return res.send({news: allNews})
})

stocksRouter.post("/make-news", async (req, res) => {
    if (req.body.password !== process.env.STOCK_PASSWORD) return res.status(400).send()
    newsHeadline()
    return res.status(200).send()
})

stocksRouter.post("/trigger-stocks", async (req, res) => {
    if (req.body.password !== process.env.STOCK_PASSWORD) return res.status(400).send()
    alterStocks()
    return res.status(200).send()
})

stocksRouter.post("/make-stock", async (req, res) => {
    if (req.body.password !== process.env.STOCK_PASSWORD) return res.status(400).send()
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    let code = ""
    for (let i = 0; i < 4; i++) {
        code += letters[Math.round(Math.random() * (letters.length - 1))]
    }
    if (store.stocks.find(s => s.code === code)) {
        return res.status(400).send({error: "Tried to randomize a stock that already existed."})
    }
    const stock = {
        code,
        price: parseFloat((Math.random() < 0.7) ? (Math.random() * 4000 + 200).toFixed(2) : (Math.random() * 60000 + 500).toFixed(2)),
        lastChange: parseFloat((Math.random() * 4 - 2).toFixed(2)),
        category: categories[Math.round(Math.random() * (categories.length - 1))],
        eventBoost: 0,
        eventRotations: 0,
        changes: []
    }
    recordStockChange(stock)
    store.stocks.push(stock)
    return res.status(200).send()
})

stocksRouter.post("/purchase-stock", auth, async (req, res) => {
    if (!req.body.code) return res.status(400).send({error: "Code was not specified when purchasing stock!"})
    if (!req.body.count) return res.status(400).send({error: "Count of stock was not provided!"})
    if (req.body.count <= 0 || req.body.count > 100) return res.status(400).send({error: "Invalid stock amount provided!"})
    const stock = store.stocks.find(s => s.code === req.body.code)
    if (!stock) {
        return res.status(400).send({error: "Specified stock code was not found!"})
    }
    if (stock.price * parseInt(req.body.count) > req.user.balance) {
        return res.status(400).send({error: "Not enough funds to buy those stocks!"})
    }
    req.user.stocksBought += parseInt(req.body.count)
    req.user.balance -= stock.price * parseInt(req.body.count)
    req.user.balance = parseFloat(req.user.balance.toFixed(2))
    let exists = false
    for (let i = 0; i < req.user.stocks.length; i++) {
        let userStock = req.user.stocks[i]
        if (userStock.stockCode === req.body.code) {
            userStock.stockCount += parseInt(req.body.count)
            exists = true
            break
        }
    }
    if (!exists || req.user.stocks.length === 0) {
        req.user.stocks.push({
            stockCode: req.body.code,
            stockCount: parseInt(req.body.count),
            stockInitial: stock.price
        })
    }
    store.saveUsers()
    return res.status(200).send()
})

stocksRouter.post("/sell-stock", auth, async (req, res) => {
    if (!req.body.code) return res.status(400).send({error: "Code was not specified when selling stock!"})
    if (!req.body.count) return res.status(400).send({error: "Count of stock was not provided!"})
    if (req.body.count <= 0) return res.status(400).send({error: "Invalid stock amount provided!"})
    const stock = store.stocks.find(s => s.code === req.body.code)
    if (!stock) {
        return res.status(400).send({error: "Specified stock code was not found!"})
    }
    let newList = []
    for (let i = 0; i < req.user.stocks.length; i++) {
        let userStock = req.user.stocks[i]
        let limit = (req.body.count > userStock.stockCount) ? userStock.stockCount : parseInt(req.body.count)
        if (userStock.stockCode === req.body.code && limit == userStock.stockCount) {
            userStock.stockCount -= limit
            req.user.balance += stock.price * limit
        } else {
            if (userStock.stockCode === req.body.code) {
                req.user.balance += stock.price * limit
                newList.push({
                    stockCode: userStock.stockCode,
                    stockCount: userStock.stockCount - parseInt(limit),
                    stockInitial: userStock.stockInitial
                })
            } else {
                newList.push({
                    stockCode: userStock.stockCode,
                    stockCount: userStock.stockCount,
                    stockInitial: userStock.stockInitial
                })
            }
        }
        if (i == req.user.stocks.length - 1) {
            req.user.stocks = newList
        }
    }
    req.user.balance = parseFloat(req.user.balance.toFixed(2))
    if (req.user.balance > req.user.highestMoney) {
        req.user.highestMoney = req.user.balance
    }
    store.saveUsers()
    return res.status(200).send()
})

stocksRouter.post("/delete-stock", async (req, res) => {
    if (req.body.password !== process.env.STOCK_PASSWORD) return res.status(400).send()
    const idx = store.stocks.findIndex(s => s.code === req.body.code)
    if (idx !== -1) {
        store.stocks.splice(idx, 1)
    }
    return res.status(200).send()
})

stocksRouter.get("/stocks", async (req, res) => {
    if (!req.query.skip || !req.query.limit) return res.status(400).send({error: "Invalid request."})
    const skip = parseInt(req.query.skip)
    const limit = parseInt(req.query.limit)
    const sliced = store.stocks.slice(skip, skip + limit + 1)
    const stocks = []
    for (let i = 0; i < sliced.length - (sliced.length > limit ? 1 : 0); i++) {
        stocks.push({
            code: sliced[i].code,
            price: sliced[i].price,
            change: sliced[i].lastChange,
            category: sliced[i].category
        })
    }
    return res.status(200).send({stocks, hasMore: sliced.length > limit})
})

stocksRouter.post("/worth", async (req, res) => {
    const stock = store.stocks.find(s => s.code === req.body.code) || null
    const correctChanges = (stock === null) ? [] : stock.changes.map((x) => {
        return {
            change: x.change.toFixed(2),
            date: x.date
        }
    })
    return res.status(200).send({
        exists: stock !== null,
        price: (stock === null) ? 0 : stock.price,
        change: (stock === null) ? 0 : stock.lastChange,
        category: (stock === null) ? "None" : stock.category,
        changes: (stock === null) ? [] : correctChanges
    })
})

module.exports = stocksRouter
