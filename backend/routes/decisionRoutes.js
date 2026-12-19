
const express = require("express");
const router = express.Router();

const {
    createDecision,
    getDecisions
} = require("../controllers/decisionController");

// Save a human decision
router.post("/", createDecision);

// Retrieve decision history
router.get("/", getDecisions);

module.exports = router;
