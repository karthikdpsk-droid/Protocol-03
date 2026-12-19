
/* =====================================================
   BRANDVAULT
   Brand Governance & Decision Memory
   Frontend - Vanilla JavaScript
   Backend API Integration - Brand Management + Copy Review
   ===================================================== */

"use strict";

/* =====================================================
   1. STORAGE
   ===================================================== */

const STORAGE_KEYS = {
    decisions: "brandvault_decisions",
    activities: "brandvault_activities",
    confirmations: "brandvault_confirmations"
};

function loadData(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        console.error("Storage loading error:", error);
        return [];
    }
}

function saveData(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        console.error("Storage saving error:", error);
        showToast("Unable to save data. Check browser storage.");
        return false;
    }
}

// Backend-managed data.
let brands = [];
let reviews = [];

// Existing localStorage-managed data.
let decisions = loadData(STORAGE_KEYS.decisions);
let activities = loadData(STORAGE_KEYS.activities);
let confirmations = loadData(STORAGE_KEYS.confirmations);

let currentReviewId = null;

let brandLoading = false;
let brandSaving = false;
let reviewLoading = false;
let reviewSaving = false;


/* =====================================================
   2. COMMON UTILITIES
   ===================================================== */

function createId() {
    if (window.crypto && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return Date.now().toString(36) +
        Math.random().toString(36).slice(2);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatDate(value) {
    if (!value) return "Not specified";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Invalid date";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function isExpired(expiryDate) {
    if (!expiryDate) return false;

    const expiry = new Date(expiryDate);

    if (Number.isNaN(expiry.getTime())) return true;

    expiry.setHours(23, 59, 59, 999);

    return expiry.getTime() < Date.now();
}

function showToast(message) {
    const container = document.getElementById("toast-container");

    if (!container) return;

    const toast = document.createElement("div");

    toast.className = "toast";
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => toast.remove(), 3500);
}

function addActivity(message) {
    activities.unshift({
        id: createId(),
        message,
        date: new Date().toISOString()
    });

    activities = activities.slice(0, 30);

    saveData(STORAGE_KEYS.activities, activities);

    renderActivities();
}

function getBrand(brandId) {
    return brands.find(
        brand => brand.id === String(brandId)
    );
}


/* =====================================================
   3. BRAND API HELPERS
   ===================================================== */

function normalizeBrand(brand) {

    if (!brand || typeof brand !== "object") {
        throw new Error("Invalid brand received from backend.");
    }

    const id = brand._id || brand.id;

    if (!id) {
        throw new Error("Brand ID missing from backend.");
    }

    return {
        ...brand,
        id: String(id),

        prohibitedWords: Array.isArray(brand.prohibitedWords)
            ? brand.prohibitedWords : [],

        approvedPhrases: Array.isArray(brand.approvedPhrases)
            ? brand.approvedPhrases : [],

        rules: Array.isArray(brand.rules)
            ? brand.rules : [],

        approvedFacts: Array.isArray(brand.approvedFacts)
            ? brand.approvedFacts : []
    };
}

function extractBrandList(response) {

    const data = response?.data ?? response;

    const list = Array.isArray(data)
        ? data
        : data?.brands;

    if (!Array.isArray(list)) {
        throw new Error("Unexpected brands API response format.");
    }

    return list.map(normalizeBrand);
}

async function loadBrands() {

    const container = document.getElementById("brand-list");

    if (brandLoading) return;

    brandLoading = true;

    if (container) {
        container.innerHTML = `
            <div class="empty-state">
                <p>Loading brands...</p>
                <small>Please wait.</small>
            </div>
        `;
    }

    try {

        const response = await apiService.brands.list();

        brands = extractBrandList(response);

        renderBrands();
        populateBrandDropdowns();
        renderDashboard();

        return brands;

    } catch (error) {

        console.error("Brand loading failed:", error);

        if (container) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>Unable to load brands.</p>
                    <small>${escapeHTML(error.message)}</small>
                    <button type="button" id="retry-brand-load">
                        Retry
                    </button>
                </div>
            `;

            document.getElementById("retry-brand-load")
                ?.addEventListener("click", loadBrands);
        }

        showToast("Unable to load brands.");

        throw error;

    } finally {
        brandLoading = false;
    }
}


/* =====================================================
   4. REVIEW API INTEGRATION
   ===================================================== */

// Extract backend review ID and normalize review fields.

function normalizeReview(review) {
    if (!review || typeof review !== "object") {
        return null;
    }

    const id = String(review._id || review.id || "");

    // Check whether a decision has already been recorded locally
    const localDecision = decisions.find(
        decision => String(decision.reviewId) === id
    );

    const rawViolations = Array.isArray(review.violations)
        ? review.violations
        : [];

    const violations = rawViolations.map(violation => ({
        term:
            violation.term ||
            violation.word ||
            violation.detectedWord ||
            violation.prohibitedWord ||
            "Unknown term",

        explanation:
            violation.explanation ||
            violation.message ||
            violation.description ||
            "A brand rule violation was detected.",

        citation: {
            exactText:
                violation.citation?.exactText ||
                violation.exactText ||
                violation.matchedText ||
                violation.term ||
                violation.word ||
                "",

            source:
                violation.citation?.source ||
                violation.source ||
                "Submitted copy"
        }
    }));

    return {
        ...review,

        id,
        brandId: String(
            review.brandId?._id ||
            review.brandId ||
            ""
        ),

        brandName:
            review.brandName ||
            review.brand?.name ||
            getBrand(review.brandId?._id || review.brandId)?.name ||
            "Unknown Brand",

        campaign: review.campaign || "Untitled Campaign",
        copy: review.copy || "",

        violations,

        brandRules: Array.isArray(review.brandRules)
            ? review.brandRules
            : [],

        suggestedCopy: review.suggestedCopy || "",

        status: (
            review.status ||
            review.reviewStatus ||
            "pending"
        ).toLowerCase(),

        // Used to prevent already-decided reviews appearing as pending
        localDecisionStatus: localDecision?.status || null,

        createdAt:
            review.createdAt ||
            review.updatedAt ||
            new Date().toISOString()
    };
}


// Extract reviews from supported response structures.

function extractReviews(response) {

    const data = response?.data ?? response;

    const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.reviews)
            ? data.reviews
            : null;

    if (!list) {
        throw new Error(
            "Unexpected review history response. Expected an array of reviews."
        );
    }

    return list.map(normalizeReview);
}


// Load review history from backend.

async function loadReviews() {

    if (reviewLoading) return reviews;

    reviewLoading = true;

    const container = document.getElementById("decision-list");

    if (container && reviews.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <p>Loading review history...</p>
            </div>
        `;
    }

    try {

        const response = await apiService.reviews.list();

        reviews = extractReviews(response);

        renderDashboard();
        renderPendingDecisions();

        return reviews;

    } catch (error) {

        console.error("Review history loading failed:", error);

        showToast("Unable to load review history.");

        throw error;

    } finally {

        reviewLoading = false;

    }
}


/* =====================================================
   5. PAGE NAVIGATION
   ===================================================== */

function navigateTo(pageId) {

    const pages = document.querySelectorAll(".page");

    const target = document.getElementById(pageId);

    if (!target) return;

    pages.forEach(page => page.classList.remove("active"));

    target.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {

        link.classList.toggle(
            "active",
            link.dataset.page === pageId
        );

    });

    const titles = {
        dashboard: "Dashboard",
        brands: "Brand Configuration",
        review: "Copy Review",
        decisions: "Decision Center",
        memory: "Decision Memory",
        precedents: "Precedent Finder"
    };

    const breadcrumb = document.getElementById("breadcrumb-title");

    if (breadcrumb) {
        breadcrumb.textContent = titles[pageId] || "Dashboard";
    }

    if (pageId === "brands") renderBrands();

    if (pageId === "review") populateBrandDropdowns();

    if (pageId === "decisions") renderPendingDecisions();

    if (pageId === "memory") renderMemory();

    if (pageId === "precedents") populateBrandDropdowns();

    if (pageId === "dashboard") renderDashboard();

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-link").forEach(link => {

    link.addEventListener("click", event => {

        event.preventDefault();

        navigateTo(link.dataset.page);

    });

});

document.querySelectorAll("[data-goto]").forEach(button => {

    button.addEventListener("click", () => {
        navigateTo(button.dataset.goto);
    });

});

/* =====================================================
   6. DASHBOARD
   ===================================================== */


/* =====================================================
   6. DASHBOARD
   BRANDVAULT - HUMAN ACCEPT INTEGRATION
   ===================================================== */

function renderDashboard() {

    // Pending reviews awaiting human decisions
    const pending = reviews.filter(
        review => review.status === "pending"
    ).length;

    // Approved decisions
    const approved = decisions.filter(
        decision => decision.status === "approved"
    ).length;

    // Dashboard statistics
    const totalBrandsElement =
        document.getElementById("total-brands");

    const totalReviewsElement =
        document.getElementById("total-reviews");

    const pendingApprovalsElement =
        document.getElementById("pending-approvals");

    const approvedDecisionsElement =
        document.getElementById("approved-decisions");

    if (totalBrandsElement)
        totalBrandsElement.textContent = brands.length;

    if (totalReviewsElement)
        totalReviewsElement.textContent = reviews.length;

    if (pendingApprovalsElement)
        pendingApprovalsElement.textContent = pending;

    if (approvedDecisionsElement)
        approvedDecisionsElement.textContent = approved;

    // Render pending reviews with human actions
    renderDashboardPendingReviews();

    // Render recent activities
    renderActivities();
}


/* =====================================================
   DASHBOARD - PENDING HUMAN REVIEWS
   ===================================================== */

function renderDashboardPendingReviews() {

    const container = document.getElementById(
        "dashboard-pending-reviews"
    );

    if (!container) return;

    const pendingReviews = reviews.filter(
        review => review.status === "pending"
    );

    if (!pendingReviews.length) {

        container.innerHTML = `
            <div class="empty-state">
                <span>✓</span>
                <p>No pending reviews</p>
                <small>All submitted reviews have been processed.</small>
            </div>
        `;

        return;
    }

    container.innerHTML = pendingReviews.map(review => `

        <div class="decision-card">

            <h4>
                ${escapeHTML(review.brandName)}
            </h4>

            <p>
                Campaign:
                ${escapeHTML(review.campaign)}
            </p>

            <p>
                Detected violations:
                ${Array.isArray(review.violations)
                    ? review.violations.length
                    : 0}
            </p>

            <p>
                Submitted:
                ${formatDate(review.createdAt)}
            </p>

            <span class="status-badge">
                Pending Human Review
            </span>

            <div class="decision-actions">

                <button
                    type="button"
                    class="approve-button"
                    data-dashboard-accept="${escapeHTML(review.id)}">

                    ✓ Human Accept

                </button>

                <button
                    type="button"
                    class="reject-button"
                    data-dashboard-reject="${escapeHTML(review.id)}">

                    ✕ Reject

                </button>

            </div>

        </div>

    `).join("");
}


/* =====================================================
   DASHBOARD - HUMAN DECISION EVENTS
   ===================================================== */

const dashboardPendingContainer =
    document.getElementById("dashboard-pending-reviews");

if (dashboardPendingContainer) {

    dashboardPendingContainer.addEventListener(
        "click",
        event => {

            const acceptButton = event.target.closest(
                "[data-dashboard-accept]"
            );

            const rejectButton = event.target.closest(
                "[data-dashboard-reject]"
            );

            if (!acceptButton && !rejectButton) return;

            const reviewId = acceptButton
                ? acceptButton.dataset.dashboardAccept
                : rejectButton.dataset.dashboardReject;

            const review = reviews.find(
                item => String(item.id) === String(reviewId)
            );

            if (!review || review.status !== "pending") {

                showToast("This review is no longer pending.");

                return;
            }

            const action = acceptButton
                ? "approved"
                : "rejected";

            const confirmed = window.confirm(
                `Are you sure you want to ${action} this review?`
            );

            if (!confirmed) return;

            // Reuse existing human decision workflow
            recordDecision(review, action);
        }
    );
}


/* =====================================================
   RECENT ACTIVITIES
   ===================================================== */

function renderActivities() {

    const container = document.getElementById(
        "recent-activities"
    );

    if (!container) return;

    if (!activities.length) {

        container.innerHTML = `
            <div class="empty-state">
                <span>◷</span>
                <p>No activities yet.</p>
                <small>Your activities will appear here.</small>
            </div>
        `;

        return;
    }

    container.innerHTML = activities.slice(0, 6).map(activity => `
        <div class="activity-item">

            <div class="activity-icon">✓</div>

            <div>
                <strong>
                    ${escapeHTML(activity.message)}
                </strong>

                <small>
                    ${formatDate(activity.date)}
                </small>
            </div>

        </div>
    `).join("");
}


/* =====================================================
   7. BRAND CONFIGURATION
   ===================================================== */

const brandFormPanel = document.getElementById("brand-form-panel");
const brandForm = document.getElementById("brand-form");

function openBrandForm(brand = null) {

    brandForm.reset();

    document.getElementById("brand-id").value =
        brand?.id || "";

    document.getElementById("brand-form-title").textContent =
        brand ? "Edit Brand" : "Create a Brand";

    if (brand) {

        document.getElementById("brand-name").value =
            brand.name || "";

        document.getElementById("brand-voice").value =
            brand.voice || "";

        document.getElementById("brand-description").value =
            brand.description || "";

        document.getElementById("prohibited-words").value =
            (brand.prohibitedWords || []).join("\n");

        document.getElementById("approved-phrases").value =
            (brand.approvedPhrases || []).join("\n");

        document.getElementById("brand-rules").value =
            (brand.rules || []).join("\n");

        document.getElementById("approved-facts").value =
            (brand.approvedFacts || []).join("\n");
    }

    brandFormPanel.hidden = false;

    brandFormPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeBrandForm() {

    brandFormPanel.hidden = true;

    brandForm.reset();

    document.getElementById("brand-id").value = "";
}

document.getElementById("add-brand-button")
    .addEventListener("click", () => openBrandForm());

document.getElementById("close-brand-form")
    .addEventListener("click", closeBrandForm);

document.getElementById("cancel-brand-form")
    .addEventListener("click", closeBrandForm);

function getListItems(elementId) {

    const element = document.getElementById(elementId);

    if (!element) return [];

    return element.value
        .split(/[,\n]+/)
        .map(item => item.trim())
        .filter(Boolean);
}

function getBrandPayload() {

    return {

        name: document.getElementById("brand-name").value.trim(),

        voice: document.getElementById("brand-voice").value.trim(),

        description: document.getElementById("brand-description").value.trim(),

        prohibitedWords: getListItems("prohibited-words"),

        approvedPhrases: getListItems("approved-phrases"),

        rules: getListItems("brand-rules"),

        approvedFacts: getListItems("approved-facts")

    };
}

brandForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (brandSaving) return;

    const config = window.BRANDVAULT_CONFIG || {};

    const name = document.getElementById("brand-name")
        .value.trim();

    const minimumLength =
        config.validation?.minimumBrandNameLength || 2;

    const maximumLength =
        config.validation?.maximumBrandNameLength || 100;

    if (
        name.length < minimumLength ||
        name.length > maximumLength
    ) {

        showToast(
            `Brand name must contain ${minimumLength}-${maximumLength} characters.`
        );

        return;
    }

    const existingId =
        document.getElementById("brand-id").value;

    const duplicate = brands.some(brand =>
        brand.name.toLowerCase() === name.toLowerCase() &&
        brand.id !== existingId
    );

    if (duplicate) {

        showToast("A brand with this name already exists.");

        return;
    }

    const brandData = getBrandPayload();

    const submitButton = brandForm.querySelector(
        'button[type="submit"]'
    );

    const originalText = submitButton?.textContent;

    brandSaving = true;

    if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";
    }

    try {

        if (existingId) {

            await apiService.brands.update(existingId, brandData);

            showToast("Brand updated successfully!");

            addActivity(`Updated brand: ${name}`);

        } else {

            await apiService.brands.create(brandData);

            showToast("Brand created successfully!");

            addActivity(`Created brand: ${name}`);
        }

        closeBrandForm();

        await loadBrands();

    } catch (error) {

        console.error("Brand save failed:", error);

        showToast(`Unable to save brand: ${error.message}`);

    } finally {

        brandSaving = false;

        if (submitButton) {

            submitButton.disabled = false;

            submitButton.textContent =
                originalText || "Save Brand";
        }
    }
});

function renderBrands() {

    const container = document.getElementById("brand-list");

    if (!container) return;

    if (!brands.length) {

        container.innerHTML = `
            <div class="empty-state">
                <span>◈</span>
                <p>No brands configured</p>
                <small>Create your first brand to get started.</small>
            </div>
        `;

        return;
    }

    container.innerHTML = brands.map(brand => `
        <div class="brand-card">
            <div>

                <h4>${escapeHTML(brand.name)}</h4>

                <p>${escapeHTML(
                    brand.description || "No description provided."
                )}</p>

                <p>Voice: ${escapeHTML(
                    brand.voice || "Not specified"
                )}</p>

                <p>Prohibited terms:
                    ${(brand.prohibitedWords || []).length}
                </p>

                <p>Configured rules:
                    ${(brand.rules || []).length}
                </p>

            </div>

            <div class="brand-card-actions">

                <button
                    type="button"
                    data-edit-brand="${escapeHTML(brand.id)}">
                    Edit
                </button>

                <button
                    type="button"
                    data-delete-brand="${escapeHTML(brand.id)}">
                    Delete
                </button>

            </div>
        </div>
    `).join("");
}

document.getElementById("brand-list")
    .addEventListener("click", async event => {

        const editButton = event.target.closest(
            "[data-edit-brand]"
        );

        const deleteButton = event.target.closest(
            "[data-delete-brand]"
        );

        if (editButton) {

            const brand = getBrand(editButton.dataset.editBrand);

            if (brand) openBrandForm(brand);

            return;
        }

        if (deleteButton) {

            const deleteId = deleteButton.dataset.deleteBrand;

            const brand = getBrand(deleteId);

            if (!brand) return;

            const confirmed = window.confirm(
                `Delete ${brand.name}? Existing review and decision records will remain.`
            );

            if (!confirmed) return;

            deleteButton.disabled = true;
            deleteButton.textContent = "Deleting...";

            try {

                await apiService.brands.delete(deleteId);

                showToast("Brand deleted successfully!");

                addActivity(`Deleted brand: ${brand.name}`);

                await loadBrands();

            } catch (error) {

                console.error("Brand deletion failed:", error);

                showToast(`Unable to delete brand: ${error.message}`);

                deleteButton.disabled = false;
                deleteButton.textContent = "Delete";
            }
        }
    });


/* =====================================================
   8. BRAND DROPDOWNS
   ===================================================== */

function populateBrandDropdowns() {

    const reviewSelect =
        document.getElementById("review-brand");

    const precedentSelect =
        document.getElementById("precedent-brand");

    if (!reviewSelect || !precedentSelect) return;

    const previousReview = reviewSelect.value;

    const previousPrecedent = precedentSelect.value;

    reviewSelect.innerHTML = `
        <option value="">Select a brand</option>

        ${brands.map(brand => `
            <option value="${escapeHTML(brand.id)}">
                ${escapeHTML(brand.name)}
            </option>
        `).join("")}
    `;

    precedentSelect.innerHTML = `
        <option value="">All Brands</option>

        ${brands.map(brand => `
            <option value="${escapeHTML(brand.id)}">
                ${escapeHTML(brand.name)}
            </option>
        `).join("")}
    `;

    if (brands.some(brand => brand.id === previousReview)) {
        reviewSelect.value = previousReview;
    }

    if (brands.some(brand => brand.id === previousPrecedent)) {
        precedentSelect.value = previousPrecedent;
    }
}


/* =====================================================
   9. COPY REVIEW - BACKEND INTEGRATION
   ===================================================== */

const reviewCopy = document.getElementById("review-copy");

if (reviewCopy) {

    reviewCopy.addEventListener("input", () => {

        const counter = document.getElementById("character-count");

        if (counter) {
            counter.textContent =
                `${reviewCopy.value.length} characters`;
        }
    });
}


// Display backend review results.

function renderReviewResults(review) {

    const container = document.getElementById("review-results");

    if (!container || !review) return;

    const violations = review.violations || [];

    let violationHTML = "";

    if (violations.length) {

        violationHTML = violations.map(violation => {

            const citation = violation.citation || {};

            return `
                <div class="violation-card">

                    <h4>⚠ ${escapeHTML(violation.term)}</h4>

                    <p>
                        ${escapeHTML(violation.explanation)}
                    </p>

                    <div class="evidence">

                        <strong>Exact evidence:</strong><br>

                        ${escapeHTML(
                            citation.exactText ||
                            violation.term
                        )}

                        <br><br>

                        <strong>Source:</strong><br>

                        ${escapeHTML(
                            citation.source || "Backend violation detection"
                        )}

                    </div>

                </div>
            `;

        }).join("");

    } else {

        violationHTML = `
            <div class="empty-state">
                <span>✓</span>
                <p>No violations returned by backend.</p>
                <small>
                    This does not guarantee full brand compliance.
                </small>
            </div>
        `;
    }

    const manualReview = review.brandRules.length
        ? `
            <div class="evidence">

                <strong>Additional guidelines for human review:</strong>

                <ul>
                    ${review.brandRules.map(rule =>
                        `<li>${escapeHTML(rule)}</li>`
                    ).join("")}
                </ul>

            </div>
        `
        : "";

    // Only display suggested copy when backend provides it.
    const revisedHTML = review.suggestedCopy
        ? `
            <div class="revised-copy">

                <h4>Suggested Copy – Draft Only</h4>

                <p id="suggested-copy">
                    ${escapeHTML(review.suggestedCopy)}
                </p>

                <button
                    type="button"
                    class="secondary-button"
                    id="copy-suggestion">
                    Copy Suggested Copy
                </button>

            </div>
        `
        : "";

    container.innerHTML = `
        <div>

            <span class="status-badge">
                ${escapeHTML(review.status.toUpperCase())}
            </span>

            <p style="margin:15px 0;font-size:11px;">

                Brand:
                <strong>${escapeHTML(review.brandName)}</strong>

                <br>

                Campaign:
                <strong>${escapeHTML(review.campaign)}</strong>

                <br>

                Review ID:
                <strong>${escapeHTML(review.id)}</strong>

                <br>

                Submitted:
                <strong>${formatDate(review.createdAt)}</strong>

            </p>

            <h4 style="margin-bottom:12px;">
                Detected Violations: ${violations.length}
            </h4>

            ${violationHTML}

            ${manualReview}

            ${revisedHTML}

            <button
                type="button"
                class="primary-button"
                id="open-decision"
                style="margin-top:18px;">

                Continue to Human Decision →

            </button>

        </div>
    `;

    const copyButton =
        document.getElementById("copy-suggestion");

    if (copyButton) {

        copyButton.addEventListener("click", async () => {

            try {

                await navigator.clipboard.writeText(
                    review.suggestedCopy
                );

                showToast("Suggested copy copied!");

            } catch (error) {

                showToast(
                    "Clipboard unavailable. Copy the text manually."
                );
            }
        });
    }

    document.getElementById("open-decision")
        .addEventListener("click", () => {

            currentReviewId = review.id;

            navigateTo("decisions");
        });
}


// SUBMIT COPY TO BACKEND.

document.getElementById("review-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        if (reviewSaving) return;

        const brandId =
            document.getElementById("review-brand").value;

        const campaign =
            document.getElementById("review-campaign")
                .value.trim();

        const copy = reviewCopy.value.trim();

        const brand = getBrand(brandId);

        if (!brand || !campaign || !copy) {

            showToast("Please complete all required fields.");

            return;
        }

        reviewSaving = true;

        const submitButton = event.currentTarget.querySelector(
            'button[type="submit"]'
        );

        const originalText = submitButton?.textContent;

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Submitting...";
        }

        try {

            // Exact backend contract:
            // POST /api/reviews
            // { brandId, campaign, copy }

            const response = await apiService.reviews.create({

                brandId: brandId,

                campaign: campaign,

                copy: copy

            });

            // Backend returns data.review.
            const savedReview = normalizeReview(
                response?.data?.review ||
                response?.review
            );

            currentReviewId = savedReview.id;

            // Immediately display the actual POST response.
            renderReviewResults(savedReview);

            // Refresh complete review history from backend.
            try {

                await loadReviews();

                const updatedReview = reviews.find(
                    item => item.id === savedReview.id
                ) || savedReview;

                renderReviewResults(updatedReview);

            } catch (historyError) {

                // POST succeeded even if GET history failed.
                console.error(
                    "Review saved, but history refresh failed:",
                    historyError
                );

                showToast(
                    "Review submitted, but history could not refresh."
                );
            }

            addActivity(`Reviewed copy for ${brand.name}`);

            renderDashboard();

            showToast("Copy review submitted successfully!");

        } catch (error) {

            console.error(
                "Copy review submission failed:",
                error
            );

            showToast(
                `Review failed: ${error.message}`
            );

        } finally {

            reviewSaving = false;

            if (submitButton) {

                submitButton.disabled = false;

                submitButton.textContent =
                    originalText || "Submit for Review";
            }
        }
    });


/* =====================================================
   10. HUMAN DECISION CENTER
   Existing localStorage implementation
   ===================================================== */

function renderPendingDecisions() {
    const container =
        document.getElementById("pendingDecisionsList");

    if (!container) return;

    // Show only reviews that are still pending
    // and do not already have a locally recorded decision.
    const pendingReviews = reviews.filter(review =>
        review.status === "pending" &&
        !review.localDecisionStatus
    );

    if (pendingReviews.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <h3>No Pending Decisions</h3>

                <p>
                    All submitted reviews have been processed.
                    New reviews will appear here.
                </p>
            </div>
        `;

        return;
    }

    container.innerHTML = pendingReviews.map(review => {
        const brandName = escapeHTML(
            review.brandName || "Unknown Brand"
        );

        const campaign = escapeHTML(
            review.campaign || "Untitled Campaign"
        );

        const violationCount = Array.isArray(review.violations)
            ? review.violations.length
            : 0;

        const reviewId = escapeHTML(review.id);

        return `
            <div class="decision-card">

                <div class="decision-card-header">
                    <div>
                        <h3>${brandName}</h3>

                        <p>${campaign}</p>
                    </div>

                    <span class="status-badge pending">
                        Pending
                    </span>
                </div>

                <div class="decision-card-details">

                    <p>
                        <strong>Violations:</strong>
                        ${violationCount}
                    </p>

                    <p>
                        <strong>Submitted:</strong>
                        ${formatDate(review.createdAt)}
                    </p>

                </div>

                <div class="decision-card-actions">

                    <button
                        class="btn btn-primary"
                        onclick="viewReview('${reviewId}')"
                    >
                        View Review
                    </button>

                    <button
                        class="btn btn-secondary"
                        onclick="openDecisionCenter('${reviewId}')"
                    >
                        Make Decision
                    </button>

                </div>

            </div>
        `;
    }).join("");
}

document.getElementById("decision-list")
    .addEventListener("click", event => {

        const button = event.target.closest("[data-decision]");

        if (!button) return;

        const action = button.dataset.decision;

        const reviewId = button.dataset.reviewId;

        const review = reviews.find(
            item => item.id === reviewId
        );

        if (!review || review.status !== "pending") {

            showToast("This review is no longer pending.");

            return;
        }

        recordDecision(review, action);
    });

function recordDecision(review, action) {

    const reason = window.prompt(
        "Enter the reason for this decision:"
    );

    if (reason === null || !reason.trim()) {

        showToast("A decision reason is required.");

        return;
    }

    const approver = window.prompt(
        "Enter the approver's name:"
    );

    if (approver === null || !approver.trim()) {

        showToast("Approver name is required.");

        return;
    }

    let campaignScope = review.campaign;

    let expiryDate = null;

    if (action === "exception") {

        const scope = window.prompt(
            "Enter the campaign scope for this exception:",
            review.campaign
        );

        if (scope === null || !scope.trim()) {

            showToast("Exception campaign scope is required.");

            return;
        }

        campaignScope = scope.trim();

        const expiry = window.prompt(
            "Enter exception expiry date (YYYY-MM-DD):"
        );

        if (expiry === null || !expiry.trim()) {

            showToast("Exception expiry date is required.");

            return;
        }

        const parsedExpiry =
            new Date(`${expiry.trim()}T00:00:00`);

        if (
            Number.isNaN(parsedExpiry.getTime()) ||
            expiry.trim() !==
                `${parsedExpiry.getFullYear()}-${String(
                    parsedExpiry.getMonth() + 1
                ).padStart(2, "0")}-${String(
                    parsedExpiry.getDate()
                ).padStart(2, "0")}` ||
            isExpired(expiry.trim())
        ) {

            showToast("Enter a valid future expiry date.");

            return;
        }

        expiryDate = expiry.trim();
    }

    const decision = {

        id: createId(),

        reviewId: review.id,

        brandId: review.brandId,

        brandName: review.brandName,

        campaign: review.campaign,

        campaignScope,

        status: action,

        reason: reason.trim(),

        approver: approver.trim(),

        date: new Date().toISOString(),

        expiryDate,

        violationTerms: review.violations.map(
            item => item.term
        ),

        rules: review.violations.map(
            item => item.citation.exactText
        )
    };

    decisions.unshift(decision);

    if (!saveData(STORAGE_KEYS.decisions, decisions)) {

        decisions.shift();

        return;
    }

    // Decision management is still localStorage-based.
    // Do not pretend this updates the backend review status.
    review.localDecisionStatus = action;

    addActivity(
        `${action === "exception"
            ? "Granted exception"
            : action === "approved"
                ? "Approved"
                : "Rejected"}: ${review.brandName}`
    );

    renderPendingDecisions();

    renderMemory();

    renderDashboard();

    showToast("Local human decision recorded successfully.");
}


/* =====================================================
   11. DECISION MEMORY
   ===================================================== */

function getDecisionStatus(decision) {

    if (
        decision.status === "exception" &&
        isExpired(decision.expiryDate)
    ) {
        return "expired";
    }

    return decision.status;
}

function renderMemory() {

    const container = document.getElementById("memory-list");

    if (!container) return;

    const activeExceptions = decisions.filter(
        decision =>
            decision.status === "exception" &&
            !isExpired(decision.expiryDate)
    );

    const expiredExceptions = decisions.filter(
        decision =>
            decision.status === "exception" &&
            isExpired(decision.expiryDate)
    );

    document.getElementById("memory-total").textContent =
        decisions.length;

    document.getElementById("active-exceptions").textContent =
        activeExceptions.length;

    document.getElementById("expired-exceptions").textContent =
        expiredExceptions.length;

    const search = (
        document.getElementById("memory-search")?.value || ""
    ).toLowerCase();

    const filtered = decisions.filter(decision => {

        const searchable = [
            decision.brandName,
            decision.campaign,
            decision.campaignScope,
            decision.reason,
            decision.approver,
            ...(decision.rules || [])
        ].join(" ").toLowerCase();

        return searchable.includes(search);
    });

    if (!filtered.length) {

        container.innerHTML = `
            <div class="empty-state">
                <span>▤</span>
                <p>No matching decisions</p>
                <small>Recorded decisions will appear here.</small>
            </div>
        `;

        return;
    }

    container.innerHTML = filtered.map(decision => {

        const status = getDecisionStatus(decision);

        return `
            <div class="memory-card">

                <h4>
                    ${escapeHTML(decision.brandName)}
                    – ${escapeHTML(decision.campaign)}
                </h4>

                <span class="status-badge ${
                    status === "approved" ? "status-approved" :
                    status === "rejected" ? "status-rejected" :
                    status === "expired" ? "status-expired" : ""
                }">

                    ${escapeHTML(status.toUpperCase())}

                </span>

                <p>
                    <strong>Reason:</strong>
                    ${escapeHTML(decision.reason)}
                </p>

                <p>
                    <strong>Approver:</strong>
                    ${escapeHTML(decision.approver)}
                </p>

                <p>
                    <strong>Campaign Scope:</strong>
                    ${escapeHTML(decision.campaignScope)}
                </p>

                <p>
                    <strong>Decision Date:</strong>
                    ${formatDate(decision.date)}
                </p>

                <p>
                    <strong>Expiry:</strong>
                    ${formatDate(decision.expiryDate)}
                </p>

                <p>
                    <strong>Rules:</strong>
                    ${escapeHTML(
                        (decision.rules || []).join(", ") ||
                        "No prohibited terms recorded"
                    )}
                </p>

            </div>
        `;
    }).join("");
}

document.getElementById("memory-search")
    .addEventListener("input", renderMemory);


/* =====================================================
   12. PRECEDENT FINDER
   ===================================================== */

function renderPrecedents() {

    const container = document.getElementById(
        "precedent-results"
    );

    if (!container) return;

    const keyword = (
        document.getElementById("precedent-search")?.value || ""
    ).trim().toLowerCase();

    const brandId = (
        document.getElementById("precedent-brand")?.value || ""
    );

    const campaign = (
        document.getElementById("precedent-campaign")?.value || ""
    ).trim().toLowerCase();

    const expiryFilter = (
        document.getElementById("precedent-expiry")?.value || ""
    );

    const results = decisions.filter(decision => {

        if (
            brandId &&
            String(decision.brandId) !== String(brandId)
        ) {
            return false;
        }

        const searchable = [
            decision.brandName,
            decision.campaign,
            decision.campaignScope,
            decision.reason,
            decision.approver,
            decision.status,
            ...(decision.rules || []),
            ...(decision.violationTerms || [])
        ].join(" ").toLowerCase();

        if (keyword && !searchable.includes(keyword)) {
            return false;
        }

        if (
            expiryFilter === "active" &&
            (
                decision.status !== "exception" ||
                isExpired(decision.expiryDate)
            )
        ) {
            return false;
        }

        if (
            expiryFilter === "expired" &&
            getDecisionStatus(decision) !== "expired"
        ) {
            return false;
        }

        return true;
    });

    if (!results.length) {

        container.innerHTML = `
            <div class="empty-state">
                <span>⌕</span>
                <p>No matching precedents found.</p>
                <small>Try another keyword or remove some filters.</small>
            </div>
        `;

        return;
    }

    container.innerHTML = results.map(decision => {

        const status = getDecisionStatus(decision);

        const expired = status === "expired";

        const wrongCampaign = campaign &&
            (decision.campaignScope || "").toLowerCase() !== campaign;

        const conflict = expired ||
            wrongCampaign ||
            decision.status === "rejected";

        return `
            <div class="precedent-card">

                <h4>
                    ${escapeHTML(decision.brandName)}
                    – ${escapeHTML(decision.campaign)}
                </h4>

                <span class="status-badge ${
                    expired ? "status-expired" :
                    decision.status === "approved"
                        ? "status-approved" :
                    decision.status === "rejected"
                        ? "status-rejected" : ""
                }">

                    ${escapeHTML(status.toUpperCase())}

                </span>

                <p>
                    <strong>Reason:</strong>
                    ${escapeHTML(decision.reason)}
                </p>

                <p>
                    <strong>Approver:</strong>
                    ${escapeHTML(decision.approver)}
                </p>

                <p>
                    <strong>Original scope:</strong>
                    ${escapeHTML(decision.campaignScope || "Not specified")}
                </p>

                <p>
                    <strong>Expiry:</strong>
                    ${formatDate(decision.expiryDate)}
                </p>

                ${
                    expired
                    ? `<p>⚠ Expired decision. Cannot be reused as an active exception.</p>`
                    : ""
                }

                ${
                    wrongCampaign
                    ? `<p>⚠ Campaign scope mismatch.</p>`
                    : ""
                }

                ${
                    decision.status === "rejected"
                    ? `<p>⚠ Previously rejected. Human review is required.</p>`
                    : ""
                }

                ${
                    conflict
                    ? `<span class="status-badge status-expired">
                        Review Required
                    </span>`
                    : ""
                }

                <div class="decision-actions">

                    <button
                        type="button"
                        class="secondary-button"
                        data-confirm-precedent="${escapeHTML(decision.id)}">

                        Confirm Human Review

                    </button>

                </div>

            </div>
        `;

    }).join("");

    showToast(`${results.length} matching precedent(s) found.`);
}

const precedentForm = document.getElementById("precedent-form");

if (precedentForm) {

    precedentForm.addEventListener("submit", event => {

        event.preventDefault();

        renderPrecedents();

    });
}

document.getElementById("precedent-results")
    ?.addEventListener("click", event => {

        const button = event.target.closest(
            "[data-confirm-precedent]"
        );

        if (!button) return;

        const decisionId = button.dataset.confirmPrecedent;

        const decision = decisions.find(
            item => item.id === decisionId
        );

        if (!decision) return;

        const status = getDecisionStatus(decision);

        const requestedCampaign = (
            document.getElementById("precedent-campaign")?.value || ""
        ).trim();

        if (
            status === "expired" ||
            decision.status === "rejected"
        ) {

            showToast(
                "This precedent cannot be reused as an active approval."
            );

            return;
        }

        if (
            requestedCampaign &&
            requestedCampaign.toLowerCase() !==
            (decision.campaignScope || "").toLowerCase()
        ) {

            showToast(
                "Campaign mismatch. A new scoped decision is required."
            );

            return;
        }

        const confirmed = window.confirm(
            `Review previous ${decision.status} decision for ${decision.campaignScope}?

This does not approve your current content.

Continue?`
        );

        if (!confirmed) return;

        const approver = window.prompt(
            "Enter the name of the person confirming this precedent:"
        );

        if (!approver || !approver.trim()) {

            showToast("Confirmation name is required.");

            return;
        }

        confirmations.unshift({

            id: createId(),

            decisionId,

            approver: approver.trim(),

            confirmedAt: new Date().toISOString(),

            requestedCampaign

        });

        if (!saveData(STORAGE_KEYS.confirmations, confirmations)) {
            return;
        }

        addActivity(
            `Precedent reviewed by ${approver.trim()}`
        );

        showToast(
            "Precedent review recorded. No automatic approval was granted."
        );

    });


/* =====================================================
   13. GLOBAL SEARCH
   ===================================================== */

document.getElementById("global-search")
    .addEventListener("input", event => {

        const query = event.target.value.trim();

        if (!query) return;

        document.getElementById("precedent-search").value = query;

        navigateTo("precedents");

        renderPrecedents();
    });


/* =====================================================
   14. NOTIFICATIONS
   ===================================================== */

document.getElementById("notification-button")
    .addEventListener("click", () => {

        const pending = reviews.filter(
            review => review.status === "pending"
        ).length;

        const expired = decisions.filter(
            decision =>
                decision.status === "exception" &&
                isExpired(decision.expiryDate)
        ).length;

        showToast(
            `${pending} pending reviews and ${expired} expired exceptions.`
        );
    });


/* =====================================================
   15. INITIALIZATION
   ===================================================== */

async function initializeBrandVault() {

    renderDashboard();

    renderPendingDecisions();

    renderMemory();

    renderPrecedents();

    populateBrandDropdowns();

    navigateTo("dashboard");

    console.log("BrandVault frontend initialized.");

    try {

        // Load backend brands first.
        await loadBrands();

        // Then load backend review history.
        await loadReviews();

        console.log(
            "BrandVault backend integration initialized successfully."
        );

    } catch (error) {

        console.error(
            "BrandVault initialization error:",
            error
        );
    }
}

initializeBrandVault();
