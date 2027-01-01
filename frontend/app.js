const $ = (id) => document.getElementById(id);

let API_BASE = localStorage.getItem("sespApiBase") || "http://localhost:8080";
$("api-base").value = API_BASE;


// ==========================================
// NOTIFICATIONS
// ==========================================

function notify(message, type) {
    window.UI.notify(message, type);
}


// ==========================================
// FORMATTING HELPERS (via shared UI module)
// ==========================================

const formatMoney = window.UI.formatMoney;
const escapeHTML = window.UI.escapeHTML;


// ==========================================
// RESPONSIVE SIDEBAR & API POPOVER SHELL
// ==========================================

const sidebar = $("sidebar");
const sidebarOverlay = $("sidebar-overlay");
const menuToggle = $("menu-toggle");
const sidebarClose = $("sidebar-close");
const apiToggleBtn = $("api-toggle-btn");
const apiPopover = $("api-popover");

function setSidebarOpen(open) {
    if (!sidebar || !sidebarOverlay || !menuToggle) return;
    sidebar.classList.toggle("open", open);
    sidebarOverlay.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
}

if (menuToggle) menuToggle.addEventListener("click", () => setSidebarOpen(true));
if (sidebarClose) sidebarClose.addEventListener("click", () => setSidebarOpen(false));
if (sidebarOverlay) sidebarOverlay.addEventListener("click", () => setSidebarOpen(false));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        setSidebarOpen(false);
        if (apiPopover && !apiPopover.hidden) {
            apiPopover.hidden = true;
            apiToggleBtn?.setAttribute("aria-expanded", "false");
        }
    }
});

if (apiToggleBtn && apiPopover) {
    apiToggleBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        const nextHidden = !apiPopover.hidden;
        apiPopover.hidden = nextHidden;
        apiToggleBtn.setAttribute("aria-expanded", String(!nextHidden));
        if (!nextHidden) $("api-base")?.focus();
    });

    document.addEventListener("click", (event) => {
        if (!apiPopover.hidden && !event.target.closest("#api-popover") && !event.target.closest("#api-toggle-btn")) {
            apiPopover.hidden = true;
            apiToggleBtn.setAttribute("aria-expanded", "false");
        }
    });
}

function setConnectionIndicator(state, label) {
    const sidebarDot = $("sidebar-status-dot");
    const topbarDot = $("topbar-status-dot");
    const topbarText = $("topbar-status-text");
    const connLabel = $("connection-label");
    const dashStatus = $("dash-status");

    [sidebarDot, topbarDot].forEach((dot) => {
        if (!dot) return;
        dot.classList.remove("online", "offline", "checking");
        dot.classList.add(state);
    });
    if (topbarText) topbarText.textContent = label;
    if (connLabel) connLabel.textContent = label;
    if (dashStatus) dashStatus.textContent = label;
}


// ==========================================
// DISPLAY API RESULTS
// ==========================================

function showResult(id, data) {

    const target = $(id);

    if (!target) return;

    if (id === "user-output" && typeof data === "object" && data !== null) {

        target.textContent =
            "✓ User registered successfully!\n\n" +
            "User ID: " + data.id + "\n" +
            "Name: " + data.name + "\n" +
            "Email: " + data.email;

        return;
    }

    if (typeof data === "string") {
        target.textContent = data;
        return;
    }

    target.textContent = JSON.stringify(data, null, 2);
}


// ==========================================
// API REQUEST
// ==========================================

async function apiRequest(path, method = "GET", body = null) {

    const options = {
        method,
        headers: {}
    };

    if (body !== null) {

        options.headers["Content-Type"] = "application/json";

        options.body = JSON.stringify(body);
    }

    let response;

    try {

        response = await fetch(`${API_BASE}${path}`, options);

    } catch (error) {

        throw new Error(
            "Cannot connect to backend. Check Spring Boot and CORS configuration."
        );
    }

    const text = await response.text();

    let data = text;

    try {

        data = text ? JSON.parse(text) : "No response body";

    } catch {}

    if (!response.ok) {

        const detail = typeof data === "object" && data !== null
            ? (data.message || data.error || "Request failed. Please try again.")
            : (data || "Request failed. Please try again.");

        const err = new Error(detail);
        err.status = response.status;
        err.fieldErrors = (typeof data === "object" && data !== null && data.fieldErrors)
            ? data.fieldErrors
            : null;
        throw err;
    }

    return data;
}


// ==========================================
// SHARED DATA CACHE (REAL BACKEND DATA)
// ==========================================

const AppCache = {
    users: [],
    groups: [],
    groupMembers: [],
    membersGroupId: "",
    selectedGroupId: null
};

let usersSearchQuery = "";
let groupsSearchQuery = "";
let groupsCreatorFilter = "";
let membersSearchQuery = "";
let groupCreatorSelect = null;
let groupFilterCreatorSelect = null;
let memberGroupSelect = null;
let membersViewGroupSelect = null;
let memberUserSelect = null;

function navigateToView(viewId) {
    const targetBtn = document.querySelector(`.nav-link[data-view="${viewId}"]`);
    if (targetBtn) {
        targetBtn.click();
    }
}

function getUserSelectItems() {
    return (AppCache.users || []).map(user => ({
        value: user.id,
        label: user.name,
        sublabel: user.email
    }));
}

function getGroupSelectItems() {
    return (AppCache.groups || []).map(group => ({
        value: group.id,
        label: group.groupName,
        sublabel: group.createdByName ? `Created by ${group.createdByName}` : ""
    }));
}

function syncUserDependentSelects() {
    const items = getUserSelectItems();
    if (groupCreatorSelect) {
        groupCreatorSelect.setItems(items, true);
    }
    if (groupFilterCreatorSelect) {
        const creators = new Map();
        (AppCache.groups || []).forEach(g => {
            if (g.createdByUserId != null) {
                const matchedUser = AppCache.users.find(u => String(u.id) === String(g.createdByUserId));
                creators.set(String(g.createdByUserId), {
                    value: g.createdByUserId,
                    label: g.createdByName || (matchedUser ? matchedUser.name : "Unknown"),
                    sublabel: matchedUser ? matchedUser.email : ""
                });
            }
        });
        groupFilterCreatorSelect.setItems(Array.from(creators.values()), true);
    }
    syncMemberUserSelect();
}

function syncGroupDependentSelects() {
    const items = getGroupSelectItems();
    if (memberGroupSelect) {
        memberGroupSelect.setItems(items, true);
    }
    if (membersViewGroupSelect) {
        membersViewGroupSelect.setItems(items, true);
    }
}

function syncMemberUserSelect() {
    if (!memberUserSelect) return;
    const existingIds = new Set(
        (AppCache.groupMembers || []).map(m => String(m.userId))
    );
    const items = (AppCache.users || []).map(user => {
        const isMember = AppCache.membersGroupId && existingIds.has(String(user.id));
        return {
            value: user.id,
            label: user.name,
            sublabel: user.email,
            disabled: Boolean(isMember),
            badge: isMember ? "Already a member" : ""
        };
    });
    memberUserSelect.setItems(items, true);
    const currentSelected = memberUserSelect.getValue();
    if (currentSelected && AppCache.membersGroupId && existingIds.has(String(currentSelected))) {
        memberUserSelect.clear(false);
    }
}


// ==========================================
// USER MANAGEMENT (MODULE 2)
// ==========================================

function showUserFeedback(type, title, message) {
    const box = $("user-feedback");
    if (!box) return;
    box.hidden = false;
    const isError = type === "error";
    box.innerHTML = `
        <div class="result-banner ${isError ? "is-error" : ""}" role="${isError ? "alert" : "status"}">
            <span class="result-banner-icon">${isError ? window.UI.ICONS.error : window.UI.ICONS.check}</span>
            <div>
                <strong>${escapeHTML(title)}</strong>
                <p>${escapeHTML(message)}</p>
            </div>
        </div>
    `;
}

function renderUsersDirectory() {
    const container = $("users-list-container");
    const countBadge = $("users-count-badge");
    if (!container) return;

    const allUsers = AppCache.users || [];
    if (countBadge) {
        countBadge.textContent = `${allUsers.length} ${allUsers.length === 1 ? "user" : "users"}`;
    }

    if (!allUsers.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No users registered yet",
            message: "Register the first user using the form to start creating groups and sharing expenses."
        });
        return;
    }

    const query = usersSearchQuery.trim().toLowerCase();
    const filtered = query
        ? allUsers.filter(u =>
            String(u.name || "").toLowerCase().includes(query) ||
            String(u.email || "").toLowerCase().includes(query)
        )
        : allUsers;

    if (!filtered.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No matching users",
            message: `No registered user matches "${usersSearchQuery.trim()}".`
        });
        return;
    }

    container.innerHTML = `
        <div class="table-wrapper">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Email address</th>
                    </tr>
                </thead>
                <tbody>
                    ${filtered.map(user => `
                        <tr>
                            <td>
                                <div class="user-cell">
                                    <span class="user-avatar" aria-hidden="true">${escapeHTML(window.UI.getInitials(user.name))}</span>
                                    <span class="user-cell-name">${escapeHTML(user.name)}</span>
                                </div>
                            </td>
                            <td class="user-cell-email">${escapeHTML(user.email)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

async function fetchUsers(showToastOnSuccess = false) {
    const container = $("users-list-container");
    if (container) {
        container.innerHTML = window.UI.renderLoading("Loading registered users...");
    }

    try {
        const users = await apiRequest("/api/users");
        AppCache.users = Array.isArray(users) ? users : [];
        renderUsersDirectory();
        syncUserDependentSelects();
        if (showToastOnSuccess) {
            notify(`Loaded ${AppCache.users.length} registered ${AppCache.users.length === 1 ? "user" : "users"}.`, "success");
        }
        return AppCache.users;
    } catch (error) {
        if (container) {
            container.innerHTML = window.UI.renderErrorState(errorMessage(error), "retry-users");
            const retryBtn = container.querySelector('[data-retry="retry-users"]');
            if (retryBtn) retryBtn.addEventListener("click", () => fetchUsers(true));
        }
        notify(errorMessage(error), "error");
        return [];
    }
}

function validateUserForm() {
    const form = $("user-register-form");
    window.UI.clearFormErrors(form);

    const nameInput = $("user-name");
    const emailInput = $("user-email");
    const passwordInput = $("user-password");

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const password = passwordInput.value;

    let valid = true;

    if (!name) {
        window.UI.setFieldError(nameInput, "Full name is required.");
        valid = false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
        window.UI.setFieldError(emailInput, "Email address is required.");
        valid = false;
    } else if (!emailRegex.test(email)) {
        window.UI.setFieldError(emailInput, "Please enter a valid email address.");
        valid = false;
    }

    if (!password || password.length < 6) {
        window.UI.setFieldError(passwordInput, "Password must contain at least 6 characters.");
        valid = false;
    }

    return valid ? { name, email, password } : null;
}

const userRegisterForm = $("user-register-form");
if (userRegisterForm) {
    ["user-name", "user-email", "user-password"].forEach((id) => {
        const el = $(id);
        if (el) el.addEventListener("input", () => window.UI.clearFieldError(el));
    });

    const resetBtn = $("user-reset-btn");
    if (resetBtn) {
        resetBtn.addEventListener("click", () => {
            window.UI.clearFormErrors(userRegisterForm);
            const box = $("user-feedback");
            if (box) box.hidden = true;
        });
    }

    userRegisterForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const payload = validateUserForm();
        if (!payload) {
            notify("Please fix the highlighted fields.", "warning");
            return;
        }

        const btn = $("user-submit-btn");
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Registering...";

        try {
            const created = await apiRequest("/api/users/register", "POST", payload);
            showUserFeedback(
                "success",
                "User registered successfully",
                `${created.name} (${created.email}) is now ready to join groups and share expenses.`
            );
            notify(`${created.name} registered successfully.`, "success");
            userRegisterForm.reset();
            await fetchUsers(false);
        } catch (error) {
            if (error.fieldErrors) {
                if (error.fieldErrors.name) window.UI.setFieldError("user-name", error.fieldErrors.name);
                if (error.fieldErrors.email) window.UI.setFieldError("user-email", error.fieldErrors.email);
                if (error.fieldErrors.password) window.UI.setFieldError("user-password", error.fieldErrors.password);
            }
            showUserFeedback("error", "Could not register user", errorMessage(error));
            notify(errorMessage(error), "error");
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    });
}

const userSearchInput = $("user-search-input");
if (userSearchInput) {
    userSearchInput.addEventListener("input", window.UI.debounce(() => {
        usersSearchQuery = userSearchInput.value;
        renderUsersDirectory();
    }, 150));
}

const refreshUsersBtn = $("refresh-users-btn");
if (refreshUsersBtn) {
    refreshUsersBtn.addEventListener("click", () => fetchUsers(true));
}


// ==========================================
// GROUP MANAGEMENT (MODULE 3)
// ==========================================

function showGroupFeedback(type, title, message) {
    const box = $("group-feedback");
    if (!box) return;
    box.hidden = false;
    const isError = type === "error";
    box.innerHTML = `
        <div class="result-banner ${isError ? "is-error" : ""}" role="${isError ? "alert" : "status"}">
            <span class="result-banner-icon">${isError ? window.UI.ICONS.error : window.UI.ICONS.check}</span>
            <div>
                <strong>${escapeHTML(title)}</strong>
                <p>${escapeHTML(message)}</p>
            </div>
        </div>
    `;
}

function initGroupSelects() {
    const creatorHost = $("group-creator-select");
    if (creatorHost && !groupCreatorSelect) {
        groupCreatorSelect = new window.UI.SearchableSelect(creatorHost, {
            name: "createdByUserId",
            placeholder: "Select group creator...",
            searchPlaceholder: "Search users by name or email...",
            emptyText: "No registered users found. Register a user first."
        });

        const triggerBtn = creatorHost.querySelector(".sselect-trigger");
        if (triggerBtn) {
            triggerBtn.id = "group-creator-trigger";
            triggerBtn.setAttribute("aria-labelledby", "group-creator-label group-creator-trigger");
            triggerBtn.addEventListener("click", () => {
                if (!AppCache.users.length && groupCreatorSelect.isOpen) {
                    refreshCreatorDropdownIfEmpty();
                }
            });
        }
    }

    const filterHost = $("group-filter-creator");
    if (filterHost && !groupFilterCreatorSelect) {
        groupFilterCreatorSelect = new window.UI.SearchableSelect(filterHost, {
            placeholder: "All creators",
            searchPlaceholder: "Filter by creator...",
            emptyText: "No creators yet",
            onChange: (value) => {
                groupsCreatorFilter = value;
                renderGroupsDirectory();
            }
        });
    }
}

async function refreshCreatorDropdownIfEmpty() {
    if (!groupCreatorSelect) return;
    groupCreatorSelect.setLoading(true);
    try {
        const users = await apiRequest("/api/users");
        AppCache.users = Array.isArray(users) ? users : [];
        renderUsersDirectory();
        syncUserDependentSelects();
    } catch (error) {
        notify(errorMessage(error), "error");
    } finally {
        groupCreatorSelect.setLoading(false);
    }
}

function renderGroupsDirectory() {
    const container = $("groups-list-container");
    const countBadge = $("groups-count-badge");
    if (!container) return;

    const allGroups = AppCache.groups || [];
    if (countBadge) {
        countBadge.textContent = `${allGroups.length} ${allGroups.length === 1 ? "group" : "groups"}`;
    }

    if (!allGroups.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No groups created yet",
            message: "Create your first group to start adding members, recording expenses, and splitting bills."
        });
        return;
    }

    const query = groupsSearchQuery.trim().toLowerCase();
    const filtered = allGroups.filter(group => {
        const matchesCreator = !groupsCreatorFilter || String(group.createdByUserId) === String(groupsCreatorFilter);
        if (!matchesCreator) return false;
        if (!query) return true;
        return String(group.groupName || "").toLowerCase().includes(query) ||
            String(group.createdByName || "").toLowerCase().includes(query);
    });

    if (!filtered.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No matching groups",
            message: "Try adjusting your search query or creator filter."
        });
        return;
    }

    container.innerHTML = `
        <div class="group-card-grid">
            ${filtered.map(group => `
                <article class="group-card-modern">
                    <div class="group-card-top">
                        <span class="group-card-icon" aria-hidden="true">${escapeHTML(window.UI.getInitials(group.groupName))}</span>
                        <div class="group-card-info">
                            <h4>${escapeHTML(group.groupName)}</h4>
                            <span>Created by ${escapeHTML(group.createdByName || "Unknown")}</span>
                        </div>
                    </div>
                    <div class="group-card-actions">
                        <button type="button" class="btn btn-secondary btn-sm" data-group-action="members" data-group-id="${escapeHTML(String(group.id))}">Members</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-group-action="expenses" data-group-id="${escapeHTML(String(group.id))}">Expenses</button>
                        <button type="button" class="btn btn-ghost btn-sm" data-group-action="balances" data-group-id="${escapeHTML(String(group.id))}">Balances</button>
                    </div>
                </article>
            `).join("")}
        </div>
    `;

    container.querySelectorAll("[data-group-action]").forEach(btn => {
        btn.addEventListener("click", () => {
            const gid = btn.dataset.groupId;
            const action = btn.dataset.groupAction;
            const chosen = allGroups.find(g => String(g.id) === String(gid));
            if (chosen) {
                AppCache.selectedGroupId = chosen.id;
                const dashGroup = $("dash-group");
                if (dashGroup) dashGroup.textContent = chosen.groupName;
            }
            navigateToView(action);
        });
    });
}

async function fetchGroups(showToastOnSuccess = false) {
    const container = $("groups-list-container");
    if (container) {
        container.innerHTML = window.UI.renderLoading("Loading groups...");
    }

    try {
        const groups = await apiRequest("/api/groups");
        AppCache.groups = Array.isArray(groups) ? groups : [];
        syncUserDependentSelects();
        syncGroupDependentSelects();
        renderGroupsDirectory();
        if (showToastOnSuccess) {
            notify(`Loaded ${AppCache.groups.length} ${AppCache.groups.length === 1 ? "group" : "groups"}.`, "success");
        }
        return AppCache.groups;
    } catch (error) {
        if (container) {
            container.innerHTML = window.UI.renderErrorState(errorMessage(error), "retry-groups");
            const retryBtn = container.querySelector('[data-retry="retry-groups"]');
            if (retryBtn) retryBtn.addEventListener("click", () => fetchGroups(true));
        }
        notify(errorMessage(error), "error");
        return [];
    }
}

async function loadGroupsModuleData() {
    initGroupSelects();
    if (groupCreatorSelect) groupCreatorSelect.setLoading(true);
    await Promise.all([fetchUsers(false), fetchGroups(false)]);
    if (groupCreatorSelect) {
        groupCreatorSelect.setLoading(false);
        syncUserDependentSelects();
    }
}

initGroupSelects();

const groupCreateForm = $("group-create-form");
if (groupCreateForm) {
    const groupNameInput = $("group-name");
    if (groupNameInput) {
        groupNameInput.addEventListener("input", () => window.UI.clearFieldError(groupNameInput));
    }

    const groupResetBtn = $("group-reset-btn");
    if (groupResetBtn) {
        groupResetBtn.addEventListener("click", () => {
            window.UI.clearFormErrors(groupCreateForm);
            if (groupCreatorSelect) groupCreatorSelect.clear(false);
            const box = $("group-feedback");
            if (box) box.hidden = true;
        });
    }

    groupCreateForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        window.UI.clearFormErrors(groupCreateForm);

        const groupName = groupNameInput ? groupNameInput.value.trim() : "";
        const createdByUserId = groupCreatorSelect ? groupCreatorSelect.getValue() : "";

        let valid = true;
        if (!groupName) {
            window.UI.setFieldError(groupNameInput, "Group name is required.");
            valid = false;
        }
        if (!createdByUserId) {
            window.UI.setFieldError($("group-creator-select"), "Please select the user creating this group.");
            valid = false;
        }
        if (!valid) {
            notify("Please fix the highlighted fields.", "warning");
            return;
        }

        const btn = $("group-submit-btn");
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Creating...";

        try {
            const created = await apiRequest("/api/groups", "POST", {
                groupName,
                createdByUserId: Number(createdByUserId)
            });
            showGroupFeedback(
                "success",
                "Group created successfully",
                `"${created.groupName}" created by ${created.createdByName}. You can now add members and expenses.`
            );
            notify(`Group "${created.groupName}" created.`, "success");
            groupCreateForm.reset();
            if (groupCreatorSelect) groupCreatorSelect.clear(false);
            await fetchGroups(false);
        } catch (error) {
            if (error.fieldErrors) {
                if (error.fieldErrors.groupName) window.UI.setFieldError(groupNameInput, error.fieldErrors.groupName);
                if (error.fieldErrors.createdByUserId) window.UI.setFieldError($("group-creator-select"), error.fieldErrors.createdByUserId);
            }
            showGroupFeedback("error", "Could not create group", errorMessage(error));
            notify(errorMessage(error), "error");
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    });
}

const groupSearchInput = $("group-search-input");
if (groupSearchInput) {
    groupSearchInput.addEventListener("input", window.UI.debounce(() => {
        groupsSearchQuery = groupSearchInput.value;
        renderGroupsDirectory();
    }, 150));
}

const refreshGroupsBtn = $("refresh-groups-btn");
if (refreshGroupsBtn) {
    refreshGroupsBtn.addEventListener("click", () => loadGroupsModuleData());
}


// ==========================================
// GROUP MEMBERS MANAGEMENT (MODULE 4)
// ==========================================

function showMemberFeedback(type, title, message) {
    const box = $("member-feedback");
    if (!box) return;
    box.hidden = false;
    const isError = type === "error";
    box.innerHTML = `
        <div class="result-banner ${isError ? "is-error" : ""}" role="${isError ? "alert" : "status"}">
            <span class="result-banner-icon">${isError ? window.UI.ICONS.error : window.UI.ICONS.check}</span>
            <div>
                <strong>${escapeHTML(title)}</strong>
                <p>${escapeHTML(message)}</p>
            </div>
        </div>
    `;
}

function handleMembersGroupSelected(groupId, source = "add") {
    const nextId = groupId ? String(groupId) : "";
    AppCache.membersGroupId = nextId;

    if (source !== "add" && memberGroupSelect && memberGroupSelect.getValue() !== nextId) {
        memberGroupSelect.setValue(nextId, false);
    }
    if (source !== "view" && membersViewGroupSelect && membersViewGroupSelect.getValue() !== nextId) {
        membersViewGroupSelect.setValue(nextId, false);
    }

    if (nextId) {
        const chosenGroup = AppCache.groups.find(g => String(g.id) === nextId);
        if (chosenGroup) {
            AppCache.selectedGroupId = chosenGroup.id;
            const dashGroup = $("dash-group");
            if (dashGroup) dashGroup.textContent = chosenGroup.groupName;
        }
        fetchGroupMembers(nextId, false);
    } else {
        AppCache.groupMembers = [];
        syncMemberUserSelect();
        renderMembersDirectory();
    }
}

function initMemberSelects() {
    const groupHost = $("member-group-select");
    if (groupHost && !memberGroupSelect) {
        memberGroupSelect = new window.UI.SearchableSelect(groupHost, {
            name: "groupId",
            placeholder: "Select a group...",
            searchPlaceholder: "Search groups by name...",
            emptyText: "No groups found. Create a group first.",
            onChange: (value) => handleMembersGroupSelected(value, "add")
        });
        const triggerBtn = groupHost.querySelector(".sselect-trigger");
        if (triggerBtn) {
            triggerBtn.id = "member-group-trigger";
            triggerBtn.setAttribute("aria-labelledby", "member-group-label member-group-trigger");
        }
    }

    const viewGroupHost = $("members-view-group-select");
    if (viewGroupHost && !membersViewGroupSelect) {
        membersViewGroupSelect = new window.UI.SearchableSelect(viewGroupHost, {
            placeholder: "Select group to view...",
            searchPlaceholder: "Search groups...",
            emptyText: "No groups available",
            onChange: (value) => handleMembersGroupSelected(value, "view")
        });
    }

    const userHost = $("member-user-select");
    if (userHost && !memberUserSelect) {
        memberUserSelect = new window.UI.SearchableSelect(userHost, {
            name: "userId",
            placeholder: "Select user to add...",
            searchPlaceholder: "Search users by name or email...",
            emptyText: "No registered users found. Register a user first."
        });
        const triggerBtn = userHost.querySelector(".sselect-trigger");
        if (triggerBtn) {
            triggerBtn.id = "member-user-trigger";
            triggerBtn.setAttribute("aria-labelledby", "member-user-label member-user-trigger");
        }
    }
}

function renderMembersDirectory() {
    const container = $("members-list-container");
    const countBadge = $("members-count-badge");
    const titleEl = $("members-panel-title");
    const subtitleEl = $("members-panel-subtitle");
    if (!container) return;

    const groupId = AppCache.membersGroupId;
    const chosenGroup = AppCache.groups.find(g => String(g.id) === String(groupId));

    if (!groupId) {
        if (titleEl) titleEl.textContent = "Group members";
        if (subtitleEl) subtitleEl.textContent = "Select a group to view, search, or remove members.";
        if (countBadge) countBadge.textContent = "0 members";
        container.innerHTML = window.UI.renderEmptyState({
            title: "Select a group",
            message: "Choose a group from the dropdown to see its current members."
        });
        return;
    }

    if (titleEl) {
        titleEl.textContent = chosenGroup ? `${chosenGroup.groupName}` : "Group members";
    }
    if (subtitleEl) {
        subtitleEl.textContent = chosenGroup && chosenGroup.createdByName
            ? `Created by ${chosenGroup.createdByName}`
            : "Members currently in this group.";
    }

    const members = AppCache.groupMembers || [];
    if (countBadge) {
        countBadge.textContent = `${members.length} ${members.length === 1 ? "member" : "members"}`;
    }

    if (!members.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No members in this group yet",
            message: "Use the Add a member form to include people in this group."
        });
        return;
    }

    const query = membersSearchQuery.trim().toLowerCase();
    const filtered = query
        ? members.filter(m =>
            String(m.userName || "").toLowerCase().includes(query) ||
            String(m.email || "").toLowerCase().includes(query)
        )
        : members;

    if (!filtered.length) {
        container.innerHTML = window.UI.renderEmptyState({
            title: "No matching members",
            message: `No member in this group matches "${membersSearchQuery.trim()}".`
        });
        return;
    }

    container.innerHTML = `
        <div class="table-wrapper">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Member</th>
                        <th>Email address</th>
                        <th class="table-action-col">Action</th>
                    </tr>
                </thead>
                <tbody>
                    ${filtered.map(member => `
                        <tr>
                            <td>
                                <div class="user-cell">
                                    <span class="user-avatar" aria-hidden="true">${escapeHTML(window.UI.getInitials(member.userName))}</span>
                                    <span class="user-cell-name">${escapeHTML(member.userName)}</span>
                                </div>
                            </td>
                            <td class="user-cell-email">${escapeHTML(member.email)}</td>
                            <td class="table-action-col">
                                <button type="button"
                                    class="btn btn-delete btn-sm"
                                    data-remove-member-id="${escapeHTML(String(member.id))}"
                                    data-remove-member-name="${escapeHTML(member.userName)}">
                                    Remove
                                </button>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;

    container.querySelectorAll("[data-remove-member-id]").forEach(btn => {
        btn.addEventListener("click", () => {
            handleRemoveMember(btn.dataset.removeMemberId, btn.dataset.removeMemberName);
        });
    });
}

async function fetchGroupMembers(groupId, showToastOnSuccess = false) {
    if (!groupId) {
        AppCache.groupMembers = [];
        syncMemberUserSelect();
        renderMembersDirectory();
        return [];
    }

    const container = $("members-list-container");
    if (container) {
        container.innerHTML = window.UI.renderLoading("Loading group members...");
    }

    try {
        const members = await apiRequest(`/api/group-members/group/${encodeURIComponent(groupId)}`);
        if (String(AppCache.membersGroupId) !== String(groupId)) {
            return [];
        }
        AppCache.groupMembers = Array.isArray(members) ? members : [];
        syncMemberUserSelect();
        renderMembersDirectory();
        if (showToastOnSuccess) {
            notify(`Loaded ${AppCache.groupMembers.length} ${AppCache.groupMembers.length === 1 ? "member" : "members"}.`, "success");
        }
        return AppCache.groupMembers;
    } catch (error) {
        if (container) {
            container.innerHTML = window.UI.renderErrorState(errorMessage(error), "retry-members");
            const retryBtn = container.querySelector('[data-retry="retry-members"]');
            if (retryBtn) retryBtn.addEventListener("click", () => fetchGroupMembers(groupId, true));
        }
        notify(errorMessage(error), "error");
        return [];
    }
}

async function handleRemoveMember(memberId, memberName) {
    const chosenGroup = AppCache.groups.find(g => String(g.id) === String(AppCache.membersGroupId));
    const groupLabel = chosenGroup ? chosenGroup.groupName : "this group";

    const confirmed = await window.UI.confirmAction({
        title: "Remove group member?",
        message: `Remove ${memberName} from "${groupLabel}"? They can be added again later.`,
        confirmText: "Remove",
        cancelText: "Cancel",
        variant: "danger"
    });

    if (!confirmed) return;

    try {
        await apiRequest(`/api/group-members/${encodeURIComponent(memberId)}`, "DELETE");
        showMemberFeedback(
            "success",
            "Member removed",
            `${memberName} has been removed from "${groupLabel}".`
        );
        notify(`${memberName} removed from "${groupLabel}".`, "success");
        await fetchGroupMembers(AppCache.membersGroupId, false);
    } catch (error) {
        showMemberFeedback("error", "Could not remove member", errorMessage(error));
        notify(errorMessage(error), "error");
    }
}

async function loadMembersModuleData() {
    initMemberSelects();
    if (memberGroupSelect) memberGroupSelect.setLoading(true);
    if (membersViewGroupSelect) membersViewGroupSelect.setLoading(true);
    if (memberUserSelect) memberUserSelect.setLoading(true);

    await Promise.all([fetchUsers(false), fetchGroups(false)]);

    if (memberGroupSelect) memberGroupSelect.setLoading(false);
    if (membersViewGroupSelect) membersViewGroupSelect.setLoading(false);
    if (memberUserSelect) memberUserSelect.setLoading(false);

    syncGroupDependentSelects();

    // Respect group chosen from Group cards ("Members" quick action)
    const targetGroupId = AppCache.selectedGroupId
        ? String(AppCache.selectedGroupId)
        : (AppCache.membersGroupId || "");

    if (targetGroupId && AppCache.groups.some(g => String(g.id) === targetGroupId)) {
        AppCache.membersGroupId = targetGroupId;
        memberGroupSelect?.setValue(targetGroupId, false);
        membersViewGroupSelect?.setValue(targetGroupId, false);
        await fetchGroupMembers(targetGroupId, false);
    } else {
        AppCache.membersGroupId = "";
        AppCache.groupMembers = [];
        syncMemberUserSelect();
        renderMembersDirectory();
    }
}

initMemberSelects();

const memberAddForm = $("member-add-form");
if (memberAddForm) {
    const memberResetBtn = $("member-reset-btn");
    if (memberResetBtn) {
        memberResetBtn.addEventListener("click", () => {
            window.UI.clearFormErrors(memberAddForm);
            memberUserSelect?.clear(false);
            const box = $("member-feedback");
            if (box) box.hidden = true;
        });
    }

    memberAddForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        window.UI.clearFormErrors(memberAddForm);

        const groupId = memberGroupSelect ? memberGroupSelect.getValue() : "";
        const userId = memberUserSelect ? memberUserSelect.getValue() : "";

        let valid = true;
        if (!groupId) {
            window.UI.setFieldError($("member-group-select"), "Please select a group.");
            valid = false;
        }
        if (!userId) {
            window.UI.setFieldError($("member-user-select"), "Please select a user to add.");
            valid = false;
        }
        if (groupId && userId && AppCache.groupMembers.some(m => String(m.userId) === String(userId) && String(m.groupId) === String(groupId))) {
            window.UI.setFieldError($("member-user-select"), "This user is already a member of the selected group.");
            valid = false;
        }
        if (!valid) {
            notify("Please fix the highlighted fields.", "warning");
            return;
        }

        const btn = $("member-submit-btn");
        const originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = "Adding...";

        try {
            const added = await apiRequest("/api/group-members", "POST", {
                groupId: Number(groupId),
                userId: Number(userId)
            });
            showMemberFeedback(
                "success",
                "Member added successfully",
                `${added.userName} (${added.email}) has been added to "${added.groupName}".`
            );
            notify(`${added.userName} added to "${added.groupName}".`, "success");
            memberUserSelect?.clear(false);
            await fetchGroupMembers(groupId, false);
        } catch (error) {
            if (error.fieldErrors) {
                if (error.fieldErrors.groupId) window.UI.setFieldError($("member-group-select"), error.fieldErrors.groupId);
                if (error.fieldErrors.userId) window.UI.setFieldError($("member-user-select"), error.fieldErrors.userId);
            }
            showMemberFeedback("error", "Could not add member", errorMessage(error));
            notify(errorMessage(error), "error");
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    });
}

const memberSearchInput = $("member-search-input");
if (memberSearchInput) {
    memberSearchInput.addEventListener("input", window.UI.debounce(() => {
        membersSearchQuery = memberSearchInput.value;
        renderMembersDirectory();
    }, 150));
}

const refreshMembersBtn = $("refresh-members-btn");
if (refreshMembersBtn) {
    refreshMembersBtn.addEventListener("click", () => {
        if (AppCache.membersGroupId) {
            fetchGroupMembers(AppCache.membersGroupId, true);
        } else {
            loadMembersModuleData();
        }
    });
}


// ==========================================
// BALANCE MANAGEMENT
// ==========================================

function renderBalances(data) {

    const target = $("balances-output");

    if (!data || !Array.isArray(data.memberBalances)) {

        target.textContent = "Invalid balance response.";

        return;
    }

    const members = data.memberBalances;

    const settlements = data.settlements || [];

    let html = `

        <div class="balance-summary">

            <h3>${escapeHTML(data.groupName)}</h3>

            <p>Total Group Expenses</p>

            <h2>${formatMoney(data.totalExpense)}</h2>

        </div>

        <h3>Member Balances</h3>

        <table class="balance-table">

            <thead>
                <tr>
                    <th>Member</th>
                    <th>Total Paid</th>
                    <th>Total Share</th>
                    <th>Balance</th>
                </tr>
            </thead>

            <tbody>
    `;

    members.forEach(member => {

        const balance = Number(member.balance);

        const balanceClass = balance >= 0 ? "positive" : "negative";

        html += `

            <tr>

                <td>${escapeHTML(member.userName)}</td>

                <td>${formatMoney(member.totalPaid)}</td>

                <td>${formatMoney(member.totalShare)}</td>

                <td class="${balanceClass}">
                    ${balance > 0 ? "+" : ""}${formatMoney(balance)}
                </td>

            </tr>

        `;
    });

    html += `

            </tbody>

        </table>

        <h3>Settlement Suggestions</h3>

    `;

    if (settlements.length === 0) {

        html += "<p>All members are settled. No payments required.</p>";

    } else {

        settlements.forEach(item => {

            html += `

                <div class="settlement-card">

                    <div>

                        <strong>${escapeHTML(item.fromUserName)}</strong>

                        <small>pays</small>

                        <strong>${escapeHTML(item.toUserName)}</strong>

                    </div>

                    <h3>${formatMoney(item.amount)}</h3>

                </div>

            `;
        });
    }

    target.innerHTML = html;
}


// ==========================================
// EXPENSE MANAGEMENT
// ==========================================

function renderExpenses(data) {

    const target = $("expenses-output");

    const expenses = Array.isArray(data) ? data : [data];

    if (!expenses.length) {

        target.innerHTML = `
            <div class="empty-state">
                <h3>No expenses found</h3>
                <p>There are no expenses recorded for this group.</p>
            </div>
        `;

        return;
    }

    const total = expenses.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0
    );

    target.innerHTML = `

        <div class="expense-summary">

            <div class="summary-box">

                <span>TOTAL EXPENSES</span>

                <h2>${formatMoney(total)}</h2>

            </div>

            <div class="summary-box">

                <span>TRANSACTIONS</span>

                <h2>${expenses.length}</h2>

            </div>

        </div>

        <div class="expense-heading">

            <h3>Expense History</h3>

            <span>${escapeHTML(expenses[0].groupName)}</span>

        </div>

        <div class="table-wrapper">

            <table class="data-table">

                <thead>

                    <tr>

                        <th>ID</th>

                        <th>Description</th>

                        <th>Paid By</th>

                        <th>Date</th>

                        <th>Amount</th>

                    </tr>

                </thead>

                <tbody>

                    ${expenses.map(expense => `

                        <tr>

                            <td>
                                <span class="expense-id">
                                    #${expense.id}
                                </span>
                            </td>

                            <td>
                                <strong>
                                    ${escapeHTML(expense.description)}
                                </strong>
                            </td>

                            <td>
                                <div class="payer-info">

                                    <span class="payer-avatar">
                                        ${escapeHTML(
                                            (expense.paidByName || "U")
                                            .trim()
                                            .charAt(0)
                                            .toUpperCase()
                                        )}
                                    </span>

                                    ${escapeHTML(expense.paidByName)}

                                </div>
                            </td>

                            <td>
                                ${escapeHTML(expense.expenseDate)}
                            </td>

                            <td class="amount-text">
                                ${formatMoney(expense.amount)}
                            </td>

                        </tr>

                    `).join("")}

                </tbody>

            </table>

        </div>

    `;
}


// ==========================================
// EXPENSE SPLITS MANAGEMENT
// ==========================================

function renderSplits(data) {

    const target = $("splits-output");

    const splits = Array.isArray(data) ? data : [data];

    if (!splits.length) {

        target.innerHTML = `
            <div class="empty-state">
                <h3>No splits found</h3>
                <p>Generate expense splits to view member shares.</p>
            </div>
        `;

        return;
    }

    const total = splits.reduce(
        (sum, split) => sum + Number(split.shareAmount || 0),
        0
    );

    target.innerHTML = `

        <div class="split-summary">

            <div>

                <span>TOTAL SPLIT AMOUNT</span>

                <h2>${formatMoney(total)}</h2>

            </div>

            <div>

                <span>MEMBERS</span>

                <h2>${splits.length}</h2>

            </div>

        </div>

        <h3 class="history-title">Individual Expense Shares</h3>

        <div class="split-list">

            ${splits.map(split => `

                <div class="split-card">

                    <div class="split-card-top">

                        <span class="split-id">
                            SPLIT #${split.id}
                        </span>

                        <span class="split-amount">
                            ${formatMoney(split.shareAmount)}
                        </span>

                    </div>

                    <h3>${escapeHTML(split.description)}</h3>

                    <div class="split-details">

                        <div>

                            <span>MEMBER</span>

                            <strong>
                                ${escapeHTML(split.userName)}
                            </strong>

                        </div>

                        <div>

                            <span>USER ID</span>

                            <strong>
                                ${split.userId}
                            </strong>

                        </div>

                        <div>

                            <span>PAID BY</span>

                            <strong>
                                ${escapeHTML(split.paidByName)}
                            </strong>

                        </div>

                        <div>

                            <span>EXPENSE ID</span>

                            <strong>
                                #${split.expenseId}
                            </strong>

                        </div>

                    </div>

                </div>

            `).join("")}

        </div>

    `;
}


// ==========================================
// PAYMENT MANAGEMENT
// ==========================================

function renderPayments(data) {

    const target = $("payments-output");

    const payments = Array.isArray(data) ? data : [data];

    if (!payments.length) {

        target.innerHTML = `
            <div class="empty-state">
                <h3>No payments found</h3>
                <p>Payment records will appear here.</p>
            </div>
        `;

        return;
    }

    const total = payments.reduce(
        (sum, payment) => sum + Number(payment.amount || 0),
        0
    );

    target.innerHTML = `

        <div class="payment-summary">

            <div>

                <span>TOTAL PAYMENTS</span>

                <h2>${formatMoney(total)}</h2>

            </div>

            <div>

                <span>TRANSACTIONS</span>

                <h2>${payments.length}</h2>

            </div>

        </div>

        <h3 class="history-title">Payment History</h3>

        <div class="payment-list">

            ${payments.map(payment => `

                <div class="payment-card">

                    <div class="payment-top">

                        <span class="payment-badge">
                            PAYMENT #${payment.id}
                        </span>

                        <strong>
                            ${formatMoney(payment.amount)}
                        </strong>

                    </div>

                    <h3>
                        ${escapeHTML(payment.description)}
                    </h3>

                    <div class="payment-transfer">

                        <div class="payment-person">

                            <small>PAID BY</small>

                            <strong>
                                ${escapeHTML(payment.paidByName)}
                            </strong>

                            <span>
                                User #${payment.paidByUserId}
                            </span>

                        </div>

                        <div class="transfer-arrow">
                            →
                        </div>

                        <div class="payment-person">

                            <small>RECEIVED BY</small>

                            <strong>
                                ${escapeHTML(payment.receivedByName)}
                            </strong>

                            <span>
                                User #${payment.receivedByUserId}
                            </span>

                        </div>

                    </div>

                    <div class="payment-footer">

                        <span>
                            Group: ${escapeHTML(payment.groupName)}
                        </span>

                        <span>
                            ${escapeHTML(payment.paymentDate)}
                        </span>

                    </div>

                </div>

            `).join("")}

        </div>

    `;
}


// ==========================================
// ERROR HANDLING
// ==========================================

function errorMessage(error) {

    return error?.message ||
        "Something went wrong. Check the backend and try again.";
}


// ==========================================
// BACKEND URL SETTINGS
// ==========================================

$("save-api").addEventListener("click", () => {

    API_BASE = $("api-base").value.trim().replace(/\/+$/, "");

    localStorage.setItem("sespApiBase", API_BASE);

    if (apiPopover) {
        apiPopover.hidden = true;
        apiToggleBtn?.setAttribute("aria-expanded", "false");
    }

    notify("Backend URL saved.", "success");

    checkConnection();

});


// ==========================================
// SIDEBAR NAVIGATION
// ==========================================

document.querySelectorAll(".nav-link").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".nav-link").forEach(b =>
            b.classList.remove("active")
        );

        document.querySelectorAll(".view").forEach(v =>
            v.classList.remove("active")
        );

        button.classList.add("active");

        $(button.dataset.view).classList.add("active");

        $("page-title").textContent =
            button.querySelector("span:last-child").textContent;

        setSidebarOpen(false);

        if (button.dataset.view === "users") {
            fetchUsers(false);
        } else if (button.dataset.view === "groups") {
            loadGroupsModuleData();
        } else if (button.dataset.view === "members") {
            loadMembersModuleData();
        }

    });

});


// ==========================================
// FORM DATA CONVERSION
// ==========================================

function formToObject(form) {

    const data = {};

    const numeric = [
        "amount",
        "groupId",
        "paidByUserId",
        "receivedByUserId",
        "userId",
        "expenseId"
    ];

    for (const [key, value] of new FormData(form).entries()) {

        data[key] = numeric.includes(key)
            ? Number(value)
            : value;

    }

    return data;
}


// ==========================================
// FORM SUBMISSION
// ==========================================

document.querySelectorAll("form[data-endpoint]").forEach(form => {

    const button = form.querySelector("button");

    const originalText = button.textContent;

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const output = form.dataset.output;

        button.disabled = true;

        button.textContent = "Sending...";

        try {

            const result = await apiRequest(
                form.dataset.endpoint,
                form.dataset.method,
                formToObject(form)
            );

            showResult(output, result);

            notify("Request completed successfully.");

            form.reset();

        } catch (error) {

            showResult(output, errorMessage(error));

            notify("Request failed.");

        } finally {

            button.disabled = false;

            button.textContent = originalText;

        }

    });

});


// ==========================================
// LOAD DATA FUNCTION
// ==========================================

async function load(path, outputId) {

    try {

        const result = await apiRequest(path);

        switch (outputId) {

            case "expenses-output":
                renderExpenses(result);
                break;

            case "splits-output":
                renderSplits(result);
                break;

            case "payments-output":
                renderPayments(result);
                break;

            default:
                showResult(outputId, result);

        }

        notify("Data loaded successfully.");

    } catch (error) {

        showResult(outputId, errorMessage(error));

        notify("Could not load data.");

    }

}


// ==========================================
// EXPENSE EVENTS
// ==========================================

$("load-expenses").addEventListener("click", () => {

    const id = $("expenses-group-id").value;

    if (!id) {
        return notify("Enter a group ID first.");
    }

    load(
        `/api/expenses/group/${encodeURIComponent(id)}`,
        "expenses-output"
    );

});


// ==========================================
// EXPENSE SPLITS EVENTS
// ==========================================

$("load-splits").addEventListener("click", () => {

    const id = $("split-expense-id").value;

    if (!id) {
        return notify("Enter an expense ID first.");
    }

    load(
        `/api/expense-splits/expense/${encodeURIComponent(id)}`,
        "splits-output"
    );

});


// ==========================================
// BALANCE EVENTS
// ==========================================

$("load-balances").addEventListener("click", async () => {

    const id = $("balance-group-id").value;

    if (!id) {
        return notify("Enter a group ID first.");
    }

    try {

        const result = await apiRequest(
            `/api/balances/group/${encodeURIComponent(id)}`
        );

        renderBalances(result);

        $("dash-group").textContent = result.groupName;

        $("dash-group-id").textContent = result.groupId;

        notify("Balances loaded successfully.");

    } catch (error) {

        showResult("balances-output", errorMessage(error));

        notify("Could not load balances.");

    }

});


// ==========================================
// PAYMENT EVENTS
// ==========================================

$("load-payments").addEventListener("click", () => {

    const id = $("payments-group-id").value;

    if (!id) {
        return notify("Enter a group ID first.");
    }

    load(
        `/api/payments/group/${encodeURIComponent(id)}`,
        "payments-output"
    );

});


// ==========================================
// BACKEND CONNECTION CHECK
// ==========================================

async function checkConnection() {

    setConnectionIndicator("checking", "Checking...");

    try {

        await apiRequest("/api/groups");

        setConnectionIndicator("online", "Connected");

        $("dash-group").textContent = "Ready";

        $("dash-group-id").textContent = "Select a group";

    } catch (error) {

        setConnectionIndicator("offline", "Not connected");

        $("dash-group").textContent = "—";

        $("dash-group-id").textContent = "—";

    }

}


// ==========================================
// INITIAL CONNECTION CHECK
// ==========================================

checkConnection();