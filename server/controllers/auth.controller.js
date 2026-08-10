
import { OAuth2Client } from "google-auth-library"
import getToken from "../config/token.js"
import User from "../models/user.model.js"

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID)

export const googleAuth = async (req, res) => {
    try {
        const { credential, name } = req.body; // Google ID token from frontend

        if (!credential) {
            return res.status(400).json({ message: "Google credential is required" })
        }

        // Verify the token with Google — this is the critical missing piece
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID
        })

        const payload = ticket.getPayload()
        const { email } = payload

        console.log("Google Payload:", payload);
        console.log("Google Name:", name);

        if (!email) {
            return res.status(400).json({ message: "Email not found in Google account" })
        }

        let user = await User.findOne({ email });

if (!user) {
    user = await User.create({ name, email });
} else if (!user.name && name) {
    user.name = name;
    await user.save();
}
        const token = await getToken(user._id)

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 7 * 24 * 60 * 60 * 1000
        })
        console.log("User:", user);
        return res.status(200).json(user)

    } catch (error) {
        return res.status(500).json({ message: `Google auth error: ${error.message}` })
    }
}

export const logOut = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict"
        })
        return res.status(200).json({ message: "LogOut Successfully" })
    } catch (error) {
        return res.status(500).json({ message: `Log out error: ${error.message}` })
    }
}