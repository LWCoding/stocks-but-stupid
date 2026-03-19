const store = require("../data/store")

const auth = (req, res, next) => {
    try {
        const userId = req.session.userId
        if (!userId) throw new Error()
        const user = store.users.find(u => u.id === userId)
        if (!user) throw new Error()
        req.user = user
        next()
    } catch (error) {
        return res.status(401).redirect("/login")
    }
}

module.exports = auth
