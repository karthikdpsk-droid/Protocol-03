
const mongoose = require("mongoose");
const Brand = require("../models/Brand");

// Convert MongoDB document into API response format
const formatBrand = (brand) => ({
    id: brand._id.toString(),
    name: brand.name,
    description: brand.description,
    voice: brand.voice,
    prohibitedWords: brand.prohibitedWords,
    approvedPhrases: brand.approvedPhrases,
    rules: brand.rules,
    approvedFacts: brand.approvedFacts,
    createdAt: brand.createdAt,
    updatedAt: brand.updatedAt
});

// Check database connection
const checkDatabase = (res) => {
    if (mongoose.connection.readyState !== 1) {
        res.status(503).json({
            success: false,
            message: "Database is not connected",
            data: null
        });
        return false;
    }
    return true;
};

// CREATE BRAND
const createBrand = async (req, res, next) => {
    try {
        if (!checkDatabase(res)) return;

        const {
            name,
            description,
            voice,
            prohibitedWords,
            approvedPhrases,
            rules,
            approvedFacts
        } = req.body;

        if (!name || typeof name !== "string" || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Brand name is required",
                data: null
            });
        }

        const arrayFields = {
            prohibitedWords,
            approvedPhrases,
            rules,
            approvedFacts
        };

        for (const [field, value] of Object.entries(arrayFields)) {
            if (value !== undefined &&
                (!Array.isArray(value) ||
                 !value.every(item => typeof item === "string"))) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be an array of strings`,
                    data: null
                });
            }
        }

        const brand = await Brand.create({
            name,
            description,
            voice,
            prohibitedWords,
            approvedPhrases,
            rules,
            approvedFacts
        });

        return res.status(201).json({
            success: true,
            message: "Brand created successfully",
            data: formatBrand(brand)
        });

    } catch (error) {
        next(error);
    }
};

// GET ALL BRANDS
const getAllBrands = async (req, res, next) => {
    try {
        if (!checkDatabase(res)) return;

        const brands = await Brand.find().sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: "Brands retrieved successfully",
            data: {
                brands: brands.map(formatBrand)
            }
        });

    } catch (error) {
        next(error);
    }
};

// GET BRAND BY ID
const getBrandById = async (req, res, next) => {
    try {
        if (!checkDatabase(res)) return;

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid brand ID",
                data: null
            });
        }

        const brand = await Brand.findById(id);

        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            message: "Brand retrieved successfully",
            data: formatBrand(brand)
        });

    } catch (error) {
        next(error);
    }
};

// UPDATE BRAND
const updateBrand = async (req, res, next) => {
    try {
        if (!checkDatabase(res)) return;

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid brand ID",
                data: null
            });
        }

        const allowedFields = [
            "name",
            "description",
            "voice",
            "prohibitedWords",
            "approvedPhrases",
            "rules",
            "approvedFacts"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update",
                data: null
            });
        }

        if (updates.name !== undefined &&
            (typeof updates.name !== "string" || !updates.name.trim())) {
            return res.status(400).json({
                success: false,
                message: "Brand name cannot be empty",
                data: null
            });
        }

        const arrayFields = [
            "prohibitedWords",
            "approvedPhrases",
            "rules",
            "approvedFacts"
        ];

        for (const field of arrayFields) {
            if (updates[field] !== undefined &&
                (!Array.isArray(updates[field]) ||
                 !updates[field].every(item => typeof item === "string"))) {
                return res.status(400).json({
                    success: false,
                    message: `${field} must be an array of strings`,
                    data: null
                });
            }
        }

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();
        }

        const brand = await Brand.findByIdAndUpdate(
            id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            message: "Brand updated successfully",
            data: formatBrand(brand)
        });

    } catch (error) {
        next(error);
    }
};

// DELETE BRAND
const deleteBrand = async (req, res, next) => {
    try {
        if (!checkDatabase(res)) return;

        const { id } = req.params;

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid brand ID",
                data: null
            });
        }

        const brand = await Brand.findByIdAndDelete(id);

        if (!brand) {
            return res.status(404).json({
                success: false,
                message: "Brand not found",
                data: null
            });
        }

        return res.status(200).json({
            success: true,
            message: "Brand deleted successfully",
            data: null
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    createBrand,
    getAllBrands,
    getBrandById,
    updateBrand,
    deleteBrand
};
