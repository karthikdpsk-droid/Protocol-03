
const mongoose = require("mongoose");

const violationSchema = new mongoose.Schema(
    {
        type: { type: String, required: true },
        message: { type: String, required: true },
        evidence: { type: String, default: "" },
        matchedText: { type: String, default: "" }
    },
    { _id: false }
);

const reviewSchema = new mongoose.Schema(
    {
        brandId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Brand",
            required: true
        },
        brandName: { type: String, required: true },
        campaign: { type: String, required: true, trim: true },
        originalCopy: { type: String, required: true },
        violations: { type: [violationSchema], default: [] },
        suggestedCopy: { type: String, default: "" },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        }
    },
    { timestamps: true, versionKey: false }
);

module.exports = mongoose.model("Review", reviewSchema);
