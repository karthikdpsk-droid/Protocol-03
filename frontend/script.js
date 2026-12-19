
/* =====================================================
   BRANDVAULT
   Brand Governance & Decision Memory
   Frontend Prototype - Vanilla JavaScript
   ===================================================== */

"use strict";

/* =====================================================
   1. STORAGE
   ===================================================== */

const STORAGE_KEYS = {
    brands: "brandvault_brands",
    reviews: "brandvault_reviews",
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

let brands = loadData(STORAGE_KEYS.brands);
let reviews = loadData(STORAGE_KEYS.reviews);
let decisions = loadData(STORAGE_KEYS.decisions);
let activities = loadData(STORAGE_KEYS.activities);
let confirmations = loadData(STORAGE_KEYS.confirmations);

let currentReviewId = null;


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
    return brands.find(brand => brand.id === brandId);
}


/* =====================================================
   3. PAGE NAVIGATION
   ===================================================== */

function navigateTo(pageId) {
    const target = document.getElementById(pageId);
    if (!target || !target.classList.contains("page")) return;

    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    target.classList.add("active");

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.goto === pageId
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

    const title = titles[pageId] || "Dashboard";

    document.getElementById("breadcrumb-title").textContent = title;
    document.getElementById("page-heading").textContent = title;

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
        navigateTo(link.dataset.goto);
    });
});

document.querySelectorAll("[data-goto]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.goto);
    });
});


/* =====================================================
   4. DASHBOARD
   ===================================================== */

function renderDashboard() {
    const pending = reviews.filter(
        review => review.status === "pending"
    ).length;

    const approved = decisions.filter(
        decision => decision.status === "approved"
    ).length;

    document.getElementById("total-brands").textContent = brands.length;
    document.getElementById("total-reviews").textContent = reviews.length;
    document.getElementById("pending-approvals").textContent = pending;
    document.getElementById("approved-decisions").textContent = approved;

    renderActivities();
}

function renderActivities() {
    const container = document.getElementById("recent-activities");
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
                <strong>${escapeHTML(activity.message)}</strong>
                <small>${formatDate(activity.date)}</small>
            </div>
        </div>
    `).join("");
}


/* =====================================================
   5. BRAND CONFIGURATION
   ===================================================== */

const brandFormPanel = document.getElementById("brand-form-panel");
const brandForm = document.getElementById("brand-form");

function openBrandForm(brand = null) {
    brandForm.reset();

    document.getElementById("brand-id").value = brand?.id || "";

    document.getElementById("brand-form-title").textContent =
        brand ? "Edit Brand" : "Create a Brand";

    if (brand) {
        document.getElementById("brand-name").value = brand.name || "";
        document.getElementById("brand-voice").value = brand.voice || "";
        document.getElementById("brand-description").value = brand.description || "";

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
    brandFormPanel.classList.remove("hidden");

    brandFormPanel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function closeBrandForm() {
    brandFormPanel.hidden = true;
    brandFormPanel.classList.add("hidden");
    brandForm.reset();
}

document.getElementById("add-brand-button")
    .addEventListener("click", () => openBrandForm());

document.getElementById("close-brand-form")
    .addEventListener("click", closeBrandForm);

document.getElementById("cancel-brand-form")
    .addEventListener("click", closeBrandForm);

function getLines(id) {
    return document.getElementById(id).value
        .split("\n")
        .map(item => item.trim())
        .filter(Boolean);
}

brandForm.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("brand-name").value.trim();

    if (!name) {
        showToast("Brand name is required.");
        return;
    }

    const existingId = document.getElementById("brand-id").value;

    const duplicate = brands.some(brand =>
        brand.name.toLowerCase() === name.toLowerCase() &&
        brand.id !== existingId
    );

    if (duplicate) {
        showToast("A brand with this name already exists.");
        return;
    }

    const brandData = {
        id: existingId || createId(),
        name,
        voice: document.getElementById("brand-voice").value.trim(),
        description: document.getElementById("brand-description").value.trim(),
        prohibitedWords: getLines("prohibited-words"),
        approvedPhrases: getLines("approved-phrases"),
        rules: getLines("brand-rules"),
        approvedFacts: getLines("approved-facts"),
        updatedAt: new Date().toISOString()
    };

    const previousBrands = [...brands];

    if (existingId) {
        brands = brands.map(brand =>
            brand.id === existingId ? brandData : brand
        );
    } else {
        brands.push(brandData);
    }

    if (!saveData(STORAGE_KEYS.brands, brands)) {
        brands = previousBrands;
        return;
    }

    addActivity(
        `${existingId ? "Updated" : "Created"} brand: ${name}`
    );

    closeBrandForm();
    renderBrands();
    populateBrandDropdowns();
    renderDashboard();

    showToast("Brand saved successfully!");
});

function renderBrands() {
    const container = document.getElementById("brand-list");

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
                <p>${escapeHTML(brand.description || "No description provided.")}</p>
                <p>Voice: ${escapeHTML(brand.voice || "Not specified")}</p>
                <p>Prohibited terms: ${(brand.prohibitedWords || []).length}</p>
                <p>Configured rules: ${(brand.rules || []).length}</p>
            </div>

            <div class="brand-card-actions">
                <button data-edit-brand="${escapeHTML(brand.id)}">Edit</button>
                <button data-delete-brand="${escapeHTML(brand.id)}">Delete</button>
            </div>
        </div>
    `).join("");
}

document.getElementById("brand-list")
    .addEventListener("click", event => {
        const editButton = event.target.closest("[data-edit-brand]");
        const deleteButton = event.target.closest("[data-delete-brand]");

        if (editButton) {
            const brand = getBrand(editButton.dataset.editBrand);
            if (brand) openBrandForm(brand);
        }

        if (deleteButton) {
            const deleteId = deleteButton.dataset.deleteBrand;
            const brand = getBrand(deleteId);

            if (!brand) return;

            if (!confirm(`Delete ${brand.name}? Existing records will remain.`)) {
                return;
            }

            const previousBrands = brands;
            brands = brands.filter(item => item.id !== deleteId);

            if (!saveData(STORAGE_KEYS.brands, brands)) {
                brands = previousBrands;
                return;
            }

            addActivity(`Deleted brand: ${brand.name}`);

            renderBrands();
            populateBrandDropdowns();
            renderDashboard();

            showToast("Brand deleted.");
        }
    });


/* =====================================================
   6. BRAND DROPDOWNS
   ===================================================== */

function populateBrandDropdowns() {
    const reviewSelect = document.getElementById("review-brand");
    const precedentSelect = document.getElementById("precedent-brand");

    const previousReview = reviewSelect.value;
    const previousPrecedent = precedentSelect.value;

    reviewSelect.innerHTML = `
        <option value="">Select a brand</option>
        ${brands.map(brand => `
            <option value="${escapeHTML(brand.id)}">${escapeHTML(brand.name)}</option>
        `).join("")}
    `;

    precedentSelect.innerHTML = `
        <option value="">All Brands</option>
        ${brands.map(brand => `
            <option value="${escapeHTML(brand.id)}">${escapeHTML(brand.name)}</option>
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
   7. COPY REVIEW
   ===================================================== */

const reviewCopy = document.getElementById("review-copy");

reviewCopy.addEventListener("input", () => {
    document.getElementById("character-count").textContent =
        `${reviewCopy.value.length} characters`;
});

function checkBrandRules(copy, brand) {
    const violations = [];

    (brand.prohibitedWords || []).forEach(term => {
        if (!term.trim()) return;

        const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        const pattern = new RegExp(
            `(^|[^\\p{L}\\p{N}_])(${escapedTerm})(?=$|[^\\p{L}\\p{N}_])`,
            "giu"
        );

        let match;

        while ((match = pattern.exec(copy)) !== null) {
            const start = match.index + match[1].length;

            violations.push({
                id: createId(),
                term: match[2],
                start,
                end: start + match[2].length,
                rule: `Prohibited word: "${term}"`,
                citation: {
                    type: "configured_prohibited_word",
                    exactText: term,
                    source: "Brand Configuration → Prohibited Words"
                },
                explanation: `The term "${term}" appears in the configured prohibited-word list.`
            });
        }
    });

    return violations;
}

function createSuggestedCopy(copy, violations) {
    let revised = copy;

    [...violations]
        .sort((a, b) => b.start - a.start)
        .forEach(violation => {
            revised =
                revised.slice(0, violation.start) +
                "[replace with approved wording]" +
                revised.slice(violation.end);
        });

    return revised;
}

function renderReviewResults(review) {
    const container = document.getElementById("review-results");
    if (!review) return;

    const violationHTML = review.violations.length
        ? review.violations.map(violation => `
            <div class="violation-card">
                <h4>⚠ ${escapeHTML(violation.term)}</h4>
                <p>${escapeHTML(violation.explanation)}</p>
                <div class="evidence">
                    <strong>Exact evidence:</strong><br>
                    ${escapeHTML(violation.citation.exactText)}
                    <br><br>
                    <strong>Source:</strong><br>
                    ${escapeHTML(violation.citation.source)}
                </div>
            </div>
        `).join("")
        : `
            <div class="empty-state">
                <span>✓</span>
                <p>No configured prohibited words detected.</p>
                <small>This is not a guarantee of full brand compliance.</small>
            </div>
        `;

    const manualReview = review.brandRules.length
        ? `
            <div class="evidence">
                <strong>Additional guidelines require human review:</strong>
                <ul>
                    ${review.brandRules.map(rule =>
                        `<li>${escapeHTML(rule)}</li>`
                    ).join("")}
                </ul>
            </div>
        `
        : "";

    const revisedHTML = review.violations.length
        ? `
            <div class="revised-copy">
                <h4>Suggested Copy – Draft Only</h4>
                <p id="suggested-copy">${escapeHTML(review.suggestedCopy)}</p>
                <button class="secondary-button" id="copy-suggestion">
                    Copy Suggested Copy
                </button>
            </div>
        `
        : "";

    container.innerHTML = `
        <div>
            <span class="status-badge">Human review required</span>

            <p style="margin:15px 0;font-size:11px;">
                Brand: <strong>${escapeHTML(review.brandName)}</strong><br>
                Campaign: <strong>${escapeHTML(review.campaign)}</strong>
            </p>

            <h4>Detected Violations: ${review.violations.length}</h4>

            ${violationHTML}
            ${manualReview}
            ${revisedHTML}

            <button class="primary-button" id="open-decision" style="margin-top:18px;">
                Continue to Human Decision →
            </button>
        </div>
    `;

    const copyButton = document.getElementById("copy-suggestion");

    if (copyButton) {
        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(review.suggestedCopy);
                showToast("Suggested copy copied!");
            } catch (error) {
                showToast("Clipboard unavailable. Copy the text manually.");
            }
        });
    }

    document.getElementById("open-decision")
        .addEventListener("click", () => {
            currentReviewId = review.id;
            navigateTo("decisions");
        });
}

document.getElementById("review-form")
    .addEventListener("submit", event => {
        event.preventDefault();

        const brandId = document.getElementById("review-brand").value;
        const campaign = document.getElementById("review-campaign").value.trim();
        const copy = reviewCopy.value.trim();
        const brand = getBrand(brandId);

        if (!brand || !campaign || !copy) {
            showToast("Please complete all required fields.");
            return;
        }

        const review = {
            id: createId(),
            brandId,
            brandName: brand.name,
            campaign,
            originalCopy: copy,
            violations: checkBrandRules(copy, brand),
            brandRules: [...(brand.rules || [])],
            suggestedCopy: "",
            status: "pending",
            createdAt: new Date().toISOString()
        };

        review.suggestedCopy = createSuggestedCopy(copy, review.violations);

        reviews.unshift(review);

        if (!saveData(STORAGE_KEYS.reviews, reviews)) {
            reviews.shift();
            return;
        }

        currentReviewId = review.id;

        addActivity(`Reviewed copy for ${brand.name}`);

        renderReviewResults(review);
        renderDashboard();

        showToast("Brand check completed. Human review required.");
    });


/* =====================================================
   8. HUMAN DECISION CENTER
   ===================================================== */

function renderPendingDecisions() {
    const container = document.getElementById("decision-list");

    const pendingReviews = reviews.filter(
        review => review.status === "pending"
    );

    if (!pendingReviews.length) {
        container.innerHTML = `
            <div class="empty-state">
                <span>✓</span>
                <p>No pending decisions</p>
                <small>New copy reviews will appear here.</small>
            </div>
        `;
        return;
    }

    container.innerHTML = pendingReviews.map(review => `
        <div class="decision-card">
            <h4>${escapeHTML(review.brandName)} – ${escapeHTML(review.campaign)}</h4>
            <p>${escapeHTML(review.originalCopy)}</p>
            <p>Detected violations: ${review.violations.length}</p>
            <p>Submitted: ${formatDate(review.createdAt)}</p>

            <div class="decision-actions">
                <button class="approve-button" data-decision="approved" data-review-id="${escapeHTML(review.id)}">Approve</button>
                <button class="reject-button" data-decision="rejected" data-review-id="${escapeHTML(review.id)}">Reject</button>
                <button class="exception-button" data-decision="exception" data-review-id="${escapeHTML(review.id)}">Scoped Exception</button>
            </div>
        </div>
    `).join("");
}

document.getElementById("decision-list")
    .addEventListener("click", event => {
        const button = event.target.closest("[data-decision]");
        if (!button) return;

        const review = reviews.find(
            item => item.id === button.dataset.reviewId
        );

        if (!review || review.status !== "pending") {
            showToast("This review is no longer pending.");
            return;
        }

        recordDecision(review, button.dataset.decision);
    });

function recordDecision(review, action) {
    const reason = prompt("Enter the reason for this decision:");

    if (reason === null || !reason.trim()) {
        showToast("A decision reason is required.");
        return;
    }

    const approver = prompt("Enter the approver's name:");

    if (approver === null || !approver.trim()) {
        showToast("Approver name is required.");
        return;
    }

    let campaignScope = review.campaign;
    let expiryDate = null;

    if (action === "exception") {
        const scope = prompt(
            "Enter the campaign scope for this exception:",
            review.campaign
        );

        if (scope === null || !scope.trim()) {
            showToast("Exception campaign scope is required.");
            return;
        }

        campaignScope = scope.trim();

        const expiry = prompt("Enter exception expiry date (YYYY-MM-DD):");

        if (expiry === null || !expiry.trim()) {
            showToast("Exception expiry date is required.");
            return;
        }

        const parsedExpiry = new Date(`${expiry.trim()}T00:00:00`);

        if (
            Number.isNaN(parsedExpiry.getTime()) ||
            expiry.trim() !==
            `${parsedExpiry.getFullYear()}-${String(parsedExpiry.getMonth() + 1).padStart(2, "0")}-${String(parsedExpiry.getDate()).padStart(2, "0")}` ||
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
        violationTerms: review.violations.map(item => item.term),
        rules: review.violations.map(item => item.citation.exactText)
    };

    const previousStatus = review.status;
    decisions.unshift(decision);

    if (!saveData(STORAGE_KEYS.decisions, decisions)) {
        decisions.shift();
        return;
    }

    review.status = action;
    review.decisionId = decision.id;

    if (!saveData(STORAGE_KEYS.reviews, reviews)) {
        review.status = previousStatus;
        review.decisionId = undefined;
        decisions.shift();
        saveData(STORAGE_KEYS.decisions, decisions);
        showToast("Unable to complete decision. Please retry.");
        return;
    }

    addActivity(
        `${action === "exception" ? "Granted exception" :
          action === "approved" ? "Approved" : "Rejected"}: ${review.brandName}`
    );

    renderPendingDecisions();
    renderMemory();
    renderDashboard();

    showToast("Human decision recorded successfully.");
}


/* =====================================================
   9. DECISION MEMORY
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

    const activeExceptions = decisions.filter(
        decision => decision.status === "exception" &&
                    !isExpired(decision.expiryDate)
    );

    const expiredExceptions = decisions.filter(
        decision => decision.status === "exception" &&
                    isExpired(decision.expiryDate)
    );

    document.getElementById("memory-total").textContent = decisions.length;
    document.getElementById("active-exceptions").textContent = activeExceptions.length;
    document.getElementById("expired-exceptions").textContent = expiredExceptions.length;

    const search = (
        document.getElementById("memory-search").value || ""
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
                <h4>${escapeHTML(decision.brandName)} – ${escapeHTML(decision.campaign)}</h4>

                <span class="status-badge ${
                    status === "approved" ? "status-approved" :
                    status === "rejected" ? "status-rejected" :
                    status === "expired" ? "status-expired" : ""
                }">${escapeHTML(status.toUpperCase())}</span>

                <p><strong>Reason:</strong> ${escapeHTML(decision.reason)}</p>
                <p><strong>Approver:</strong> ${escapeHTML(decision.approver)}</p>
                <p><strong>Campaign Scope:</strong> ${escapeHTML(decision.campaignScope)}</p>
                <p><strong>Decision Date:</strong> ${formatDate(decision.date)}</p>
                <p><strong>Expiry:</strong> ${formatDate(decision.expiryDate)}</p>
                <p><strong>Rules:</strong> ${escapeHTML((decision.rules || []).join(", ") || "No prohibited terms recorded")}</p>
            </div>
        `;
    }).join("");
}

document.getElementById("memory-search")
    .addEventListener("input", renderMemory);


/* =====================================================
   10. PRECEDENT FINDER
   ===================================================== */

function renderPrecedents() {
    const container = document.getElementById("precedent-results");

    const keyword = document.getElementById("precedent-search")
        .value.trim().toLowerCase();

    const brandId = document.getElementById("precedent-brand").value;

    const campaign = document.getElementById("precedent-campaign")
        .value.trim().toLowerCase();

    const expiryFilter = document.getElementById("precedent-expiry").value;

    const results = decisions.filter(decision => {
        if (brandId && decision.brandId !== brandId) return false;

        const searchable = [
            decision.brandName,
            decision.campaign,
            decision.campaignScope,
            decision.reason,
            decision.approver,
            ...(decision.rules || [])
        ].join(" ").toLowerCase();

        if (keyword && !searchable.includes(keyword)) return false;

        if (
            expiryFilter === "active" &&
            (decision.status !== "exception" ||
             isExpired(decision.expiryDate))
        ) return false;

        if (
            expiryFilter === "expired" &&
            getDecisionStatus(decision) !== "expired"
        ) return false;

        return true;
    });

    if (!results.length) {
        container.innerHTML = `
            <div class="empty-state">
                <span>⌕</span>
                <p>No matching precedents found</p>
                <small>Try changing your search filters.</small>
            </div>
        `;
        return;
    }

    container.innerHTML = results.map(decision => {
        const expired = getDecisionStatus(decision) === "expired";

        const wrongCampaign = campaign &&
            (decision.campaignScope || "").toLowerCase() !== campaign;

        const conflict = expired || wrongCampaign;

        return `
            <div class="precedent-card">
                <h4>${escapeHTML(decision.brandName)} – ${escapeHTML(decision.campaign)}</h4>

                <span class="status-badge ${
                    expired ? "status-expired" :
                    decision.status === "approved" ? "status-approved" :
                    decision.status === "rejected" ? "status-rejected" : ""
                }">${escapeHTML(getDecisionStatus(decision).toUpperCase())}</span>

                <p><strong>Reason:</strong> ${escapeHTML(decision.reason)}</p>
                <p><strong>Approver:</strong> ${escapeHTML(decision.approver)}</p>
                <p><strong>Original scope:</strong> ${escapeHTML(decision.campaignScope)}</p>
                <p><strong>Expiry:</strong> ${formatDate(decision.expiryDate)}</p>

                ${expired ? `
                    <p class="status-expired">
                        Expired decision. Cannot be reused as an active exception.
                    </p>
                ` : ""}

                ${wrongCampaign ? `
                    <p>
                        Campaign scope mismatch. This decision does not automatically apply.
                    </p>
                ` : ""}

                ${conflict ? `
                    <span class="status-badge status-expired">Conflict detected</span>
                ` : ""}

                <div class="decision-actions">
                    <button class="secondary-button"
                            data-confirm-precedent="${escapeHTML(decision.id)}">
                        Confirm Human Review
                    </button>
                </div>
            </div>
        `;
    }).join("");
}

document.getElementById("precedent-form")
    .addEventListener("submit", event => {
        event.preventDefault();
        renderPrecedents();
    });

document.getElementById("precedent-results")
    .addEventListener("click", event => {
        const button = event.target.closest("[data-confirm-precedent]");
        if (!button) return;

        const decisionId = button.dataset.confirmPrecedent;

        const decision = decisions.find(
            item => item.id === decisionId
        );

        if (!decision) return;

        const status = getDecisionStatus(decision);

        const requestedCampaign = document.getElementById("precedent-campaign")
            .value.trim();

        if (status === "expired" || decision.status === "rejected") {
            showToast("This precedent cannot be reused as an active approval.");
            return;
        }

        if (
            requestedCampaign &&
            requestedCampaign.toLowerCase() !==
            (decision.campaignScope || "").toLowerCase()
        ) {
            showToast("Campaign mismatch. A new scoped decision is required.");
            return;
        }

        const confirmed = confirm(
            `You are reviewing a previous ${decision.status} decision for ${decision.campaignScope}.\n\nThis confirmation does not approve your current content. Record the review?`
        );

        if (!confirmed) return;

        const approver = prompt(
            "Enter the name of the person confirming this precedent:"
        );

        if (!approver || !approver.trim()) {
            showToast("Confirmation name is required.");
            return;
        }

        const confirmation = {
            id: createId(),
            decisionId,
            approver: approver.trim(),
            confirmedAt: new Date().toISOString(),
            requestedCampaign
        };

        confirmations.unshift(confirmation);

        if (!saveData(STORAGE_KEYS.confirmations, confirmations)) {
            confirmations.shift();
            return;
        }

        addActivity(`Precedent reviewed by ${approver.trim()}`);

        showToast("Precedent review recorded. No automatic approval was granted.");
    });


/* =====================================================
   11. GLOBAL SEARCH
   ===================================================== */

document.getElementById("global-search")
    .addEventListener("keydown", event => {
        if (event.key !== "Enter") return;

        const query = event.target.value.trim();
        if (!query) return;

        document.getElementById("precedent-search").value = query;

        navigateTo("precedents");
        renderPrecedents();
    });


/* =====================================================
   12. NOTIFICATIONS
   ===================================================== */

document.getElementById("notification-button")
    .addEventListener("click", () => {
        const pending = reviews.filter(
            review => review.status === "pending"
        ).length;

        const expired = decisions.filter(
            decision => decision.status === "exception" &&
                        isExpired(decision.expiryDate)
        ).length;

        showToast(
            `${pending} pending reviews and ${expired} expired exceptions.`
        );
    });


/* =====================================================
   13. INITIALIZATION
   ===================================================== */

function initializeBrandVault() {
    renderBrands();
    populateBrandDropdowns();
    renderDashboard();
    renderPendingDecisions();
    renderMemory();
    renderPrecedents();

    // Hide the brand form on initial page load.
    brandFormPanel.hidden = true;
    brandFormPanel.classList.add("hidden");

    navigateTo("dashboard");

    console.log("BrandVault frontend initialized successfully.");
}

initializeBrandVault();
