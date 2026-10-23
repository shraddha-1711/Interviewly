import { OAuth2Client } from "google-auth-library";
import getToken from "../config/token.js";
import User from "../models/user.model.js";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const isProd = process.env.NODE_ENV === "production";

// "none" is required when frontend and backend are on different domains (needs secure: true)
const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
};

export const googleAuth = async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({ message: "Google credential is required" });
        }

        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        const email = payload?.email?.toLowerCase();
        const name = payload?.name; // from the VERIFIED token, not from the request body

        if (!email) {
            return res.status(400).json({ message: "Email not found in Google account" });
        }

        let user = await User.findOne({ email });

        if (!user) {
            user = await User.create({ name, email });
        } else if (!user.name && name) {
            user.name = name;
            await user.save();
        }

        const token = await getToken(user._id);

        res.cookie("token", token, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });

        return res.status(200).json(user);
    } catch (error) {
        console.error("googleAuth error:", error.message);
        return res.status(401).json({ message: "Google authentication failed" });
    }
};

export const logOut = async (req, res) => {
    try {
        res.clearCookie("token", cookieOptions);
        return res.status(200).json({ message: "LogOut Successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Log out failed" });
    }
};