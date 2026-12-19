
/* ==========================================
   BRANDVAULT - APPLICATION CONFIGURATION
   ========================================== */

window.BRANDVAULT_CONFIG = Object.freeze({

    // Application details
    appName: "BrandVault",
    appVersion: "1.0.0",

    // Application mode
    // "demo" = Use browser localStorage
    // "api"  = Connect to teammates' backend
    mode: "demo",

    // Backend configuration
    apiBaseUrl: "http://localhost:5000/api",

    // API settings
    requestTimeout: 15000,

    // Storage settings
    storagePrefix: "brandvault_",

    // Features
    features: {
        landingPage: true,
        dashboard: true,
        brandManagement: true,
        copyReview: true,
        decisionCenter: true,
        decisionMemory: true,
        precedentFinder: true,
        notifications: true
    },

    // Validation settings
    validation: {
        minimumBrandNameLength: 2,
        maximumBrandNameLength: 100,
        maximumCopyLength: 10000
    }

});

console.log("BrandVault configuration loaded successfully.");
