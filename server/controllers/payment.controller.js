import crypto from "crypto";
import razorpay from "../services/razorpay.service.js";
import Payment from "../models/payment.model.js";
import User from "../models/user.model.js";

// Source of truth for prices. NEVER trust amount/credits from the browser.
const PLANS = {
    basic: { amount: 100, credits: 150 },
    pro: { amount: 500, credits: 650 },
};

export const createOrder = async (req, res) => {
    try {
        const plan = PLANS[req.body.planId];
        if (!plan) {
            return res.status(400).json({ message: "Invalid plan" });
        }

        const order = await razorpay.orders.create({
            amount: plan.amount * 100,
            currency: "INR",
            receipt: `receipt_${Date.now()}`,
        });

        await Payment.create({
            userId: req.userId,
            planId: req.body.planId,
            amount: plan.amount,
            credits: plan.credits,
            razorpayOrderId: order.id,
            status: "created",
        });

        return res.json(order);
    } catch (error) {
        console.error("createOrder error:", error.message);
        return res.status(500).json({ success: false, message: "Could not create order." });
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
            return res.status(400).json({ message: "Missing payment verification fields" });
        }

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(razorpay_order_id + "|" + razorpay_payment_id)
            .digest("hex");

        const a = Buffer.from(expectedSignature);
        const b = Buffer.from(String(razorpay_signature));

        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return res.status(400).json({ message: "Invalid payment signature" });
        }

        // Atomic: only ONE request can flip created -> paid (prevents double credit)
        const payment = await Payment.findOneAndUpdate(
            { razorpayOrderId: razorpay_order_id, userId: req.userId, status: "created" },
            { status: "paid", razorpayPaymentId: razorpay_payment_id },
            { new: true }
        );

        if (!payment) {
            const existing = await Payment.findOne({
                razorpayOrderId: razorpay_order_id,
                userId: req.userId,
            });

            if (existing?.status === "paid") {
                const user = await User.findById(req.userId);
                return res.json({ success: true, message: "Already processed", user });
            }
            return res.status(404).json({ message: "Payment not found" });
        }

        const updatedUser = await User.findByIdAndUpdate(
            payment.userId,
            { $inc: { credits: payment.credits } },
            { new: true }
        );

        return res.json({
            success: true,
            message: "Payment verified and credits added",
            user: updatedUser,
        });
    } catch (error) {
        console.error("verifyPayment error:", error.message);
        return res.status(500).json({ message: "Failed to verify payment." });
    }
};