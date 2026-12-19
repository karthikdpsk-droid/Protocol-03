/* ==========================================
   BRANDVAULT - APPLICATION CONFIGURATION
   ========================================== */

"use strict";

window.BRANDVAULT_CONFIG = Object.freeze({

    appName: "BrandVault",
    appVersion: "1.0.0",

    // Change to "production" when deploying
    mode: "development",

    // Local backend URL
    developmentApiUrl: "http://localhost:5000/api",

    // Replace with your actual Render backend URL
    productionApiUrl: "https://protocol-03-00u9.onrender.com/api",

    // Automatically select API URL
    apiBaseUrl:
        window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1"
            ? "http://localhost:5000/api"
            : "https://protocol-03-00u9.onrender.com/api",

    requestTimeout: 15000,

    storagePrefix: "brandvault_",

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

    validation: {
        minimumBrandNameLength: 2,
        maximumBrandNameLength: 100,
        maximumCopyLength: 10000
    }

});