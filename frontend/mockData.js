
/* ==========================================
   BRANDVAULT - DEMONSTRATION DATA
   Fictional brands and rules only
   ========================================== */

const mockBrands = [
    {
        id: "brand-001",
        name: "NovaTech",
        description: "A fictional technology company.",
        voice: "Professional, innovative and friendly",

        prohibitedWords: [
            "Guaranteed",
            "Cheapest",
            "Risk-free"
        ],

        approvedPhrases: [
            "Technology for everyone",
            "Innovation made simple"
        ],

        rules: [
            "Never make unsupported performance claims.",
            "Use clear and accessible language.",
            "Avoid misleading comparisons."
        ],

        approvedFacts: [
            "Example product launch: 2027.",
            "Source: Fictional demonstration data."
        ]
    },

    {
        id: "brand-002",
        name: "GreenNest",
        description: "A fictional sustainable lifestyle brand.",
        voice: "Warm, honest and environmentally conscious",

        prohibitedWords: [
            "100% Eco-friendly",
            "Zero impact"
        ],

        approvedPhrases: [
            "Thoughtful choices for everyday living"
        ],

        rules: [
            "Environmental claims must have supporting evidence.",
            "Avoid unsupported sustainability claims."
        ],

        approvedFacts: [
            "All company information is fictional.",
            "Source: Fictional demonstration data."
        ]
    }
];

const mockCampaigns = [
    {
        id: "campaign-001",
        brandId: "brand-001",
        name: "Summer Technology Launch"
    },
    {
        id: "campaign-002",
        brandId: "brand-001",
        name: "Winter Product Campaign"
    },
    {
        id: "campaign-003",
        brandId: "brand-002",
        name: "Green Living Campaign"
    }
];

const mockDecisions = [
    {
        id: "decision-001",
        brandId: "brand-001",
        brandName: "NovaTech",
        campaign: "Summer Technology Launch",
        campaignScope: "Summer Technology Launch",
        status: "exception",
        reason: "Approved for this specific campaign.",
        approver: "Demo Administrator",
        date: "2026-12-01T10:00:00.000Z",
        expiryDate: "2027-01-15",
        rules: ["Guaranteed"]
    }
];
