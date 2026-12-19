
const Review = require("../models/Review");
const Brand = require("../models/Brand");

// POST /api/reviews - Create a copy review
const createReview = async (req, res, next) => {
    try {
        const { brandId, campaign, copy } = req.body;

        if (!brandId || !campaign || !copy) {
            return res.status(400).json({
                success: false,
                message: "brandId, campaign and copy are required",
                data: null
            });
        }

        if (!Brand.schema.path("_id").instance ||
            !require("mongoose").isValidObjectId(brandId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid brandId",
                data: null
            });
        }

        const brand = await Brand.findById(brandId);

        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
                data: null
            });
        }

        const violations = [];
        const copyText = String(copy);

        const prohibitedWords = brand.prohibitedWords || [];

        prohibitedWords.forEach((word) => {
            if (!word) return;

            const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regex = new RegExp(`\\b${escapedWord}\\b`, "gi");
            const matches = copyText.match(regex);

            if (matches) {
                violations.push({
                    type: "prohibited_word",
                    message: `Prohibited word detected: ${word}`,
                    evidence: `The word "${word}" is listed in brand restrictions.`,
                    matchedText: matches[0]
                });
            }
        });

        const review = await Review.create({
            brandId: brand._id,
            brandName: brand.name,
            campaign: String(campaign).trim(),
            originalCopy: copyText,
            violations,
            suggestedCopy: "",
            status: violations.length > 0 ? "pending" : "approved"
        });

        return res.status(201).json({
            success: true,
            message: "Review created successfully",
            data: { review }
        });
    } catch (error) {
        next(error);
    }
};

// GET /api/reviews - Get review history
const getReviews = async (req, res, next) => {
    try {
        const reviews = await Review.find()
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Reviews retrieved successfully",
            data: { reviews }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createReview,
    getReviews
};
