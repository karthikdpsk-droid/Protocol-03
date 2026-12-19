
const Decision = require("../models/Decision");
const Review = require("../models/Review");
const mongoose = require("mongoose");

// POST /api/decisions
// Create a human decision
const createDecision = async (req, res, next) => {
    try {
        const { reviewId, decision, reason, comment } = req.body;

        // Validate required fields
        if (!reviewId || !decision || !reason) {
            return res.status(400).json({
                success: false,
                message: "reviewId, decision and reason are required",
                data: null
            });
        }

        // Validate review ID
        if (!mongoose.isValidObjectId(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID",
                data: null
            });
        }

        // Check whether review exists
        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found",
                data: null
            });
        }

        // Validate decision type
        const validDecisions = [
            "approved",
            "rejected",
            "needs_revision"
        ];

        if (!validDecisions.includes(decision)) {
            return res.status(400).json({
                success: false,
                message: "Invalid decision type",
                data: null
            });
        }

        // Save decision
        const newDecision = await Decision.create({
            reviewId,
            decision,
            reason,
            comment: comment || ""
        });

        return res.status(201).json({
            success: true,
            message: "Decision saved successfully",
            data: {
                decision: newDecision
            }
        });

    } catch (error) {
        next(error);
    }
};


// GET /api/decisions
// Retrieve decision history
const getDecisions = async (req, res, next) => {
    try {
        const decisions = await Decision.find()
            .populate("reviewId", "brandName campaign originalCopy status")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Decisions retrieved successfully",
            data: {
                decisions
            }
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createDecision,
    getDecisions
};

