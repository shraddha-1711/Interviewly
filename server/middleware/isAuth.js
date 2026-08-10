import jwt from "jsonwebtoken"

const isAuth = async (req, res, next) => {
    try {
        const { token } = req.cookies

        if (!token) {
            return res.status(401).json({ message: "User does not have a token" })
        }

        const verifyToken = jwt.verify(token, process.env.JWT_SECRET)

        if (!verifyToken) {
            return res.status(401).json({ message: "User does not have a valid token" })
        }

        req.userId = verifyToken.userId

        next()

    } catch (error) {
        // jwt.verify throws (not returns null) on invalid/expired tokens —
        // that's why this ends up here, and it should be 401, not 500
        return res.status(401).json({ message: `Invalid or expired token: ${error.message}` })
    }
}

export default isAuth