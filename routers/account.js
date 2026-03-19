const express = require("express")
const detectXSS = require("../middleware/xss")
const bcrypt = require("bcryptjs")
const store = require("../data/store")

const accountRouter = express.Router()

const sanitizeUser = (user) => {
    const { password, id, ...safe } = user
    return safe
}

accountRouter.post("/register", detectXSS, async (req, res) => {
    if (req.body.password !== req.body.reenter) {
        return res.status(400).send({error: "Passwords do not match."})
    }
    if (req.body.password.length < 8) {
        return res.status(400).send({error: "Password must be at least 8 characters long."})
    }
    const preexistingUser = store.users.find(u => u.username === req.body.username)
    if (preexistingUser) {
        return res.status(400).send({error: "Account with username already exists."})
    }
    const id = store.generateId()
    const user = {
        id,
        username: req.body.username,
        password: await bcrypt.hash(req.body.password, 8),
        balance: 10000,
        worth: 10000,
        stocksBought: 0,
        highestMoney: 10000,
        highestWorth: 10000,
        stocks: []
    }
    store.users.push(user)
    store.saveUsers()
    req.session.userId = id
    return res.status(200).send()
})

accountRouter.post("/login", detectXSS, async (req, res) => {
    const preexistingUser = store.users.find(u => u.username === req.body.username)
    if (!preexistingUser) {
        return res.status(400).send({error: "Username or password is incorrect."})
    }
    const passwordsMatch = await bcrypt.compare(req.body.password, preexistingUser.password)
    if (!passwordsMatch) {
        return res.status(400).send({error: "Username or password is incorrect."})
    }
    let date = new Date()
    let cookieExpiryDate = new Date(date.getFullYear() + 1, date.getMonth(), date.getDay())
    req.session.cookie.expires = cookieExpiryDate
    req.session.userId = preexistingUser.id
    return res.status(200).send()
})

accountRouter.post("/retrieve", (req, res) => {
    const userId = req.session.userId
    if (!userId) {
        return res.status(400).send({error: "Not authenticated."})
    }
    const user = store.users.find(u => u.id === userId)
    if (!user) {
        return res.status(400).send({error: "Not authenticated."})
    }
    return res.status(200).send(sanitizeUser(user))
})

accountRouter.post("/richest", (req, res) => {
    const richest = [...store.users]
        .sort((a, b) => b.worth - a.worth)
        .slice(0, 3)
        .map(sanitizeUser)
    return res.status(200).send(richest)
})

accountRouter.post("/update", (req, res) => {
    if (req.body.password !== process.env.STOCK_PASSWORD) return res.status(400).send()
    store.stocks.forEach(stock => {
        while (stock.changes.length > 8) {
            stock.changes.shift()
        }
    })
    return res.status(200).send()
})

accountRouter.post("/logout", (req, res) => {
    req.session.destroy()
    return res.status(200).send()
})

module.exports = accountRouter
