const fs = require("fs")
const path = require("path")
const crypto = require("crypto")

const companiesPath = path.join(__dirname, "companies.json")
const usersPath = path.join(__dirname, "users.json")

const initialStocks = JSON.parse(fs.readFileSync(companiesPath, "utf8"))

let savedUsers = []
try {
    savedUsers = JSON.parse(fs.readFileSync(usersPath, "utf8"))
} catch (e) {
    savedUsers = []
}

const store = {
    users: savedUsers,
    stocks: initialStocks.map(s => ({
        ...s,
        eventBoost: s.eventBoost || 0,
        eventRotations: s.eventRotations || 0,
        changes: s.changes ? s.changes.map(c => ({ ...c })) : []
    })),
    news: [],

    generateId() {
        return crypto.randomBytes(12).toString("hex")
    },

    saveUsers() {
        fs.writeFileSync(usersPath, JSON.stringify(this.users, null, 2))
    }
}

module.exports = store
