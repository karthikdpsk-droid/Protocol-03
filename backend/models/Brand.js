
const mongoose = require("mongoose");

const brandSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Brand name is required"],
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        voice: {
            type: String,
            default: ""
        },

        prohibitedWords: {
            type: [String],
            default: []
        },

        approvedPhrases: {
            type: [String],
            default: []
        },

        rules: {
            type: [String],
            default: []
        },

        approvedFacts: {
            type: [String],
            default: []
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

const Brand = mongoose.model("Brand", brandSchema);

module.exports = Brand;
