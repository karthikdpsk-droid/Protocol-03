/* =====================================================
   BRANDVAULT - CENTRAL API SERVICE
   Brand Governance & Decision Memory
   ===================================================== */

"use strict";

/* =====================================================
   1. API CONFIGURATION
   ===================================================== */

const API_BASE_URL = "http://localhost:5000/api";

const API_CONFIG = {
    timeout: 15000,
    headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
    }
};

/* =====================================================
   2. CENTRAL REQUEST HANDLER
   ===================================================== */

const apiService = {

    async request(endpoint, options = {}) {

        const controller = new AbortController();

        const timeoutId = setTimeout(
            () => controller.abort(),
            API_CONFIG.timeout
        );

        try {

            const response = await fetch(
                `${API_BASE_URL}${endpoint}`,
                {
                    ...options,

                    headers: {
                        ...API_CONFIG.headers,
                        ...options.headers
                    },

                    signal: controller.signal
                }
            );

            // Handle empty responses (e.g. HTTP 204)
            if (response.status === 204) {
                if (!response.ok) {
                    throw new Error("Request failed.");
                }
                return null;
            }

            const contentType =
                response.headers.get("content-type") || "";

            let result;

            if (contentType.includes("application/json")) {
                result = await response.json();
            } else {
                const text = await response.text();

                if (!response.ok) {
                    throw new Error(
                        text || `HTTP Error: ${response.status}`
                    );
                }

                throw new Error(
                    "Server returned a non-JSON response."
                );
            }

            if (!response.ok || result?.success === false) {

                throw new Error(
                    result?.message ||
                    result?.error ||
                    `HTTP Error: ${response.status}`
                );
            }

            return result;

        } catch (error) {

            if (error.name === "AbortError") {
                throw new Error(
                    "Request timed out. Please check the backend server."
                );
            }

            console.error("BrandVault API Error:", error);

            throw error;

        } finally {

            clearTimeout(timeoutId);

        }
    },

    /* =================================================
       3. HTTP METHODS
       ================================================= */

    get(endpoint) {

        return this.request(endpoint, {
            method: "GET"
        });

    },

    post(endpoint, data) {

        return this.request(endpoint, {
            method: "POST",
            body: JSON.stringify(data)
        });

    },

    put(endpoint, data) {

        return this.request(endpoint, {
            method: "PUT",
            body: JSON.stringify(data)
        });

    },

    patch(endpoint, data) {

        return this.request(endpoint, {
            method: "PATCH",
            body: JSON.stringify(data)
        });

    },

    delete(endpoint) {

        return this.request(endpoint, {
            method: "DELETE"
        });

    },

    /* =================================================
       4. SERVER HEALTH CHECK
       ================================================= */

    health() {

        return this.get("/health");

    },

    /* =================================================
       5. BRAND CONFIGURATION
       ================================================= */

    brands: {

        list() {
            return apiService.get("/brands");
        },

        getById(id) {
            return apiService.get(
                `/brands/${encodeURIComponent(id)}`
            );
        },

        create(brandData) {
            return apiService.post(
                "/brands",
                brandData
            );
        },

        update(id, brandData) {
            return apiService.put(
                `/brands/${encodeURIComponent(id)}`,
                brandData
            );
        },

        delete(id) {
            return apiService.delete(
                `/brands/${encodeURIComponent(id)}`
            );
        }

    },

    /* =================================================
       6. COPY REVIEW
       ================================================= */

    reviews: {

        list() {
            return apiService.get("/reviews");
        },

        getById(id) {
            return apiService.get(
                `/reviews/${encodeURIComponent(id)}`
            );
        },

        create(reviewData) {
            return apiService.post(
                "/reviews",
                reviewData
            );
        },

        update(id, reviewData) {
            return apiService.put(
                `/reviews/${encodeURIComponent(id)}`,
                reviewData
            );
        },

        delete(id) {
            return apiService.delete(
                `/reviews/${encodeURIComponent(id)}`
            );
        }

    },

    /* =================================================
       7. HUMAN DECISION CENTER
       ================================================= */

    decisions: {

        list() {
            return apiService.get("/decisions");
        },

        getById(id) {
            return apiService.get(
                `/decisions/${encodeURIComponent(id)}`
            );
        },

        create(decisionData) {
            return apiService.post(
                "/decisions",
                decisionData
            );
        },

        update(id, decisionData) {
            return apiService.put(
                `/decisions/${encodeURIComponent(id)}`,
                decisionData
            );
        },

        delete(id) {
            return apiService.delete(
                `/decisions/${encodeURIComponent(id)}`
            );
        }

    },

    /* =================================================
       8. DECISION MEMORY
       ================================================= */

    memory: {

        list() {
            return apiService.get("/decisions");
        },

        search(keyword) {

            const query = encodeURIComponent(keyword);

            return apiService.get(
                `/decisions/search?q=${query}`
            );

        }

    },

    /* =================================================
       9. PRECEDENT FINDER
       ================================================= */

    precedents: {

        search(filters = {}) {

            const params = new URLSearchParams();

            if (filters.keyword) {
                params.set("keyword", filters.keyword);
            }

            if (filters.brandId) {
                params.set("brandId", filters.brandId);
            }

            if (filters.campaign) {
                params.set("campaign", filters.campaign);
            }

            if (filters.expiry) {
                params.set("expiry", filters.expiry);
            }

            return apiService.get(
                `/precedents?${params.toString()}`
            );

        },

        getById(id) {
            return apiService.get(
                `/precedents/${encodeURIComponent(id)}`
            );
        }

    },

    /* =================================================
       10. PRECEDENT CONFIRMATIONS
       ================================================= */

    confirmations: {

        list() {
            return apiService.get("/confirmations");
        },

        create(confirmationData) {
            return apiService.post(
                "/confirmations",
                confirmationData
            );
        }

    },

    /* =================================================
       11. RECENT ACTIVITIES
       ================================================= */

    activities: {

        list() {
            return apiService.get("/activities");
        },

        create(activityData) {
            return apiService.post(
                "/activities",
                activityData
            );
        }

    },

    /* =================================================
       12. DASHBOARD
       ================================================= */

    dashboard: {

        getSummary() {
            return apiService.get("/dashboard");
        }

    }

};

/* =====================================================
   13. CONNECTION TEST
   ===================================================== */

async function testAPIConnection() {

    try {

        console.log("Checking BrandVault backend...");

        const result = await apiService.health();

        console.log(
            "BrandVault backend connected successfully!",
            result
        );

        return true;

    } catch (error) {

        console.error(
            "BrandVault backend connection failed:",
            error.message
        );

        return false;

    }

}

/* =====================================================
   14. EXPORT FOR OTHER FRONTEND FILES
   ===================================================== */

// Makes the service accessible to app.js.

window.apiService = apiService;
window.testAPIConnection = testAPIConnection;

console.log("BrandVault API service initialized.");
