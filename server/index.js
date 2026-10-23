import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import connectDb from "./config/connectDb.js";
import authRouter from "./routes/auth.route.js";
import userRouter from "./routes/user.route.js";
import interviewRouter from "./routes/interview.route.js";
import paymentRouter from "./routes/payment.route.js";
import rateLimit from "express-rate-limit";


const app = express();

// Needed so secure cookies work behind Render/Railway/Heroku proxies
app.set("trust proxy", 1);

app.use(
    cors({
        origin: [
            "http://localhost:5173",
            "https://interviewly-1twgrvc2u-garjeshraddha0-6535s-projects.vercel.app"
        ],
        credentials: true,
    })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use(
    "/api/",
    rateLimit({
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 200,
        standardHeaders: true,
        legacyHeaders: false,
    })
);

app.get("/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRouter);
app.use("/api/user", userRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/payment", paymentRouter);

const PORT = process.env.PORT || 8000;

await connectDb();

app.listen(PORT, () => {
    console.log(`Server is running on ${PORT}`);
});