
const mongoose = require("mongoose");

const decisionSchema = new mongoose.Schema(
    {
        reviewId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Review",
            required: true
        },

        decision: {
            type: String,
            enum: ["approved", "rejected", "needs_revision"],
            required: true
        },

        reason: {
            type: String,
            required: true,
            trim: true
        },

        comment: {
            type: String,
            default: "",
            trim: true
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

module.exports = mongoose.model("Decision", decisionSchema);
