/* =====================================================
   BRANDVAULT - CENTRAL API SERVICE
   ===================================================== */

"use strict";

const APP_CONFIG = window.BRANDVAULT_CONFIG || {};

const API_BASE_URL = (
    APP_CONFIG.apiBaseUrl || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_CONFIG = {
    timeout: APP_CONFIG.requestTimeout || 15000,

    headers: {
        Accept: "application/json",
        "Content-Type": "application/json"
    }
};

/* =====================================================
   CENTRAL REQUEST HANDLER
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

            if (response.status === 204) {
                return null;
            }

            const contentType =
                response.headers.get("content-type") || "";

            let result = null;

            if (contentType.includes("application/json")) {
                result = await response.json();
            } else {

                const responseText = await response.text();

                if (!response.ok) {
                    throw new Error(
                        responseText ||
                        `HTTP Error: ${response.status}`
                    );
                }

                if (responseText.trim()) {
                    throw new Error(
                        "Server returned a non-JSON response."
                    );
                }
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
                    "Request timed out. Check the backend server."
                );
            }

            console.error("BrandVault API Error:", error);

            throw error;

        } finally {

            clearTimeout(timeoutId);

        }
    },

    /* HTTP METHODS */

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

    /* HEALTH CHECK */

    health() {
        return this.get("/health");
    },

    /* BRAND MANAGEMENT */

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
            return apiService.post("/brands", brandData);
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

    /* COPY REVIEW */

    reviews: {

        list() {
            return apiService.get("/reviews");
        },

        getById(id) {
            return apiService.get(
                `/reviews/${encodeURIComponent(id)}`
            );
        },

        create(data) {
            return apiService.post("/reviews", data);
        },

        update(id, data) {
            return apiService.put(
                `/reviews/${encodeURIComponent(id)}`,
                data
            );
        },

        delete(id) {
            return apiService.delete(
                `/reviews/${encodeURIComponent(id)}`
            );
        }
    },

    /* DECISIONS */

    decisions: {

        list() {
            return apiService.get("/decisions");
        },

        getById(id) {
            return apiService.get(
                `/decisions/${encodeURIComponent(id)}`
            );
        },

        create(data) {
            return apiService.post("/decisions", data);
        },

        update(id, data) {
            return apiService.put(
                `/decisions/${encodeURIComponent(id)}`,
                data
            );
        },

        delete(id) {
            return apiService.delete(
                `/decisions/${encodeURIComponent(id)}`
            );
        }
    },

    /* DECISION MEMORY */

    memory: {

        list() {
            return apiService.get("/decisions");
        },

        search(keyword) {
            return apiService.get(
                `/decisions/search?q=${encodeURIComponent(keyword)}`
            );
        }
    },

    /* PRECEDENT FINDER */

    precedents: {

        search(filters = {}) {

            const params = new URLSearchParams();

            Object.entries(filters).forEach(([key, value]) => {

                if (
                    value !== undefined &&
                    value !== null &&
                    value !== ""
                ) {
                    params.set(key, value);
                }

            });

            const query = params.toString();

            return apiService.get(
                `/precedents${query ? `?${query}` : ""}`
            );
        },

        getById(id) {
            return apiService.get(
                `/precedents/${encodeURIComponent(id)}`
            );
        }
    },

    /* CONFIRMATIONS */

    confirmations: {

        list() {
            return apiService.get("/confirmations");
        },

        create(data) {
            return apiService.post("/confirmations", data);
        }
    },

    /* ACTIVITIES */

    activities: {

        list() {
            return apiService.get("/activities");
        },

        create(data) {
            return apiService.post("/activities", data);
        }
    },

    /* DASHBOARD */

    dashboard: {

        getSummary() {
            return apiService.get("/dashboard");
        }
    }
};

/* =====================================================
   CONNECTION TEST
   ===================================================== */

async function testAPIConnection() {

    try {

        console.log("Checking BrandVault backend...");

        const result = await apiService.health();

        console.log(
            "Backend connected successfully!",
            result
        );

        return true;

    } catch (error) {

        console.error(
            "Backend connection failed:",
            error.message
        );

        return false;
    }
}

/* =====================================================
   EXPORT
   ===================================================== */

window.apiService = apiService;
window.testAPIConnection = testAPIConnection;

console.log(
    "BrandVault API initialized:",
    API_BASE_URL
);
