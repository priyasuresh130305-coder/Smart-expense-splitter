/* =========================================================
   Smart Expense Splitter — Reusable UI Components & Helpers
   Zero external dependencies. Real backend data only.
========================================================= */

(function (window) {
    "use strict";

    // =====================================================
    // FORMATTING & ESCAPING HELPERS
    // =====================================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[ch]);
    }

    function formatMoney(amount) {
        const num = Number(amount || 0);
        return "₹" + num.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function formatDate(dateStr) {
        if (!dateStr) return "—";
        const parsed = new Date(dateStr + (String(dateStr).length === 10 ? "T00:00:00" : ""));
        if (Number.isNaN(parsed.getTime())) return String(dateStr);
        return parsed.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function todayISO() {
        const now = new Date();
        const tzOffset = now.getTimezoneOffset() * 60000;
        return new Date(now.getTime() - tzOffset).toISOString().slice(0, 10);
    }

    function getInitials(name) {
        const cleaned = String(name || "").trim();
        if (!cleaned) return "U";
        const parts = cleaned.split(/\s+/).filter(Boolean);
        if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
        return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }

    function debounce(fn, delay = 180) {
        let timer = null;
        return function (...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }

    // Inline SVG icons (keeps layout sharp without CDN icon libs)
    const ICONS = {
        check: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>',
        error: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M12.5 7.5l-5 5M7.5 7.5l5 5"/></svg>',
        warning: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3L2.5 16.5h15L10 3z"/><path d="M10 8v4M10 14.5h.01"/></svg>',
        info: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M10 9v4.5M10 6.5h.01"/></svg>',
        chevronDown: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.5L10 12l4.5-4.5"/></svg>',
        search: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5L17 17"/></svg>',
        close: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 5.5l9 9M14.5 5.5l-9 9"/></svg>',
        inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13h4l2 3h4l2-3h4"/><path d="M5.5 5h13L21 13v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5L5.5 5z"/></svg>'
    };

    // =====================================================
    // TOAST NOTIFICATIONS
    // =====================================================

    function ensureToastContainer() {
        let container = document.getElementById("toast-container");
        if (!container) {
            container = document.createElement("div");
            container.id = "toast-container";
            container.className = "toast-container";
            container.setAttribute("aria-live", "polite");
            container.setAttribute("aria-atomic", "false");
            document.body.appendChild(container);
        }
        return container;
    }

    function inferToastType(message) {
        const text = String(message || "").toLowerCase();
        if (text.includes("fail") || text.includes("error") || text.includes("cannot") || text.includes("could not") || text.includes("invalid")) {
            return "error";
        }
        if (text.includes("success") || text.includes("saved") || text.includes("created") || text.includes("added") || text.includes("deleted") || text.includes("removed") || text.includes("updated")) {
            return "success";
        }
        if (text.includes("first") || text.includes("required") || text.includes("already") || text.includes("select ") || text.includes("enter ")) {
            return "warning";
        }
        return "info";
    }

    function notify(message, type, options = {}) {
        const container = ensureToastContainer();
        const resolvedType = ["success", "error", "warning", "info"].includes(type)
            ? type
            : inferToastType(message);
        const duration = typeof options.duration === "number" ? options.duration : (resolvedType === "error" ? 4500 : 3200);
        const titleMap = {
            success: options.title || "Success",
            error: options.title || "Error",
            warning: options.title || "Notice",
            info: options.title || "Info"
        };

        const toast = document.createElement("div");
        toast.className = `toast toast-${resolvedType}`;
        toast.setAttribute("role", resolvedType === "error" ? "alert" : "status");
        toast.innerHTML = `
            <span class="toast-icon">${ICONS[resolvedType === "success" ? "check" : resolvedType]}</span>
            <div class="toast-body">
                <strong class="toast-title">${escapeHTML(titleMap[resolvedType])}</strong>
                <div class="toast-message">${escapeHTML(message)}</div>
            </div>
            <button type="button" class="toast-close" aria-label="Dismiss notification">${ICONS.close}</button>
        `;

        // Keep at most 4 stacked toasts
        while (container.children.length >= 4) {
            container.removeChild(container.firstElementChild);
        }

        container.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add("show"));

        let removed = false;
        const dismiss = () => {
            if (removed) return;
            removed = true;
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 220);
        };

        toast.querySelector(".toast-close").addEventListener("click", dismiss);

        if (duration > 0) {
            setTimeout(dismiss, duration);
        }

        return { dismiss };
    }

    // =====================================================
    // CONFIRMATION MODAL
    // =====================================================

    function confirmAction({
        title = "Confirm action",
        message = "Are you sure you want to continue?",
        confirmText = "Confirm",
        cancelText = "Cancel",
        variant = "danger"
    } = {}) {
        return new Promise((resolve) => {
            let root = document.getElementById("confirm-modal-root");
            if (!root) {
                root = document.createElement("div");
                root.id = "confirm-modal-root";
                document.body.appendChild(root);
            }

            const previousFocus = document.activeElement;
            const backdrop = document.createElement("div");
            backdrop.className = "modal-backdrop";
            backdrop.innerHTML = `
                <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-modal-title">
                    <div class="modal-header">
                        <span class="modal-badge modal-badge-${escapeHTML(variant)}">
                            ${variant === "danger" ? ICONS.warning : ICONS.info}
                        </span>
                        <div>
                            <h3 id="confirm-modal-title">${escapeHTML(title)}</h3>
                            <p class="modal-message">${escapeHTML(message)}</p>
                        </div>
                    </div>
                    <div class="modal-actions">
                        <button type="button" class="btn btn-cancel" data-action="cancel">${escapeHTML(cancelText)}</button>
                        <button type="button" class="btn ${variant === "danger" ? "btn-danger" : "btn-primary"}" data-action="confirm">${escapeHTML(confirmText)}</button>
                    </div>
                </div>
            `;

            root.appendChild(backdrop);
            requestAnimationFrame(() => backdrop.classList.add("open"));

            const confirmBtn = backdrop.querySelector('[data-action="confirm"]');
            const cancelBtn = backdrop.querySelector('[data-action="cancel"]');
            confirmBtn.focus();

            let settled = false;
            const cleanup = (result) => {
                if (settled) return;
                settled = true;
                document.removeEventListener("keydown", onKeyDown);
                backdrop.classList.remove("open");
                setTimeout(() => {
                    backdrop.remove();
                    if (previousFocus && typeof previousFocus.focus === "function") {
                        previousFocus.focus();
                    }
                }, 160);
                resolve(result);
            };

            const onKeyDown = (event) => {
                if (event.key === "Escape") {
                    event.preventDefault();
                    cleanup(false);
                }
            };

            document.addEventListener("keydown", onKeyDown);
            cancelBtn.addEventListener("click", () => cleanup(false));
            confirmBtn.addEventListener("click", () => cleanup(true));
            backdrop.addEventListener("click", (event) => {
                if (event.target === backdrop) cleanup(false);
            });
        });
    }

    // =====================================================
    // UI STATE RENDERERS
    // =====================================================

    function renderLoading(message = "Loading data...") {
        return `
            <div class="state-box state-loading" role="status">
                <span class="spinner" aria-hidden="true"></span>
                <span>${escapeHTML(message)}</span>
            </div>
        `;
    }

    function renderEmptyState({ title = "Nothing here yet", message = "", actionHtml = "" } = {}) {
        return `
            <div class="empty-state">
                <div class="empty-icon">${ICONS.inbox}</div>
                <h4>${escapeHTML(title)}</h4>
                ${message ? `<p>${escapeHTML(message)}</p>` : ""}
                ${actionHtml ? `<div class="empty-action">${actionHtml}</div>` : ""}
            </div>
        `;
    }

    function renderErrorState(message = "Unable to load data.", retryId = "") {
        const retryBtn = retryId
            ? `<button type="button" class="btn btn-secondary btn-sm" data-retry="${escapeHTML(retryId)}">Try again</button>`
            : "";
        return `
            <div class="state-box state-error" role="alert">
                <span class="state-error-icon">${ICONS.error}</span>
                <div>
                    <strong>Something went wrong</strong>
                    <p>${escapeHTML(message)}</p>
                </div>
                ${retryBtn}
            </div>
        `;
    }

    // =====================================================
    // INLINE FORM VALIDATION HELPERS
    // =====================================================

    function setFieldError(target, message) {
        const el = typeof target === "string" ? document.getElementById(target) : target;
        if (!el) return;
        const field = el.closest(".form-field") || el.parentElement;
        if (!field) return;
        field.classList.add("has-error");
        let err = field.querySelector(".field-error");
        if (!err) {
            err = document.createElement("span");
            err.className = "field-error";
            err.setAttribute("role", "alert");
            field.appendChild(err);
        }
        err.textContent = message;
    }

    function clearFieldError(target) {
        const el = typeof target === "string" ? document.getElementById(target) : target;
        if (!el) return;
        const field = el.closest(".form-field") || el.parentElement;
        if (!field) return;
        field.classList.remove("has-error");
        const err = field.querySelector(".field-error");
        if (err) err.remove();
    }

    function clearFormErrors(form) {
        if (!form) return;
        form.querySelectorAll(".has-error").forEach((el) => el.classList.remove("has-error"));
        form.querySelectorAll(".field-error").forEach((el) => el.remove());
    }

    // =====================================================
    // REUSABLE SEARCHABLE SELECT (SINGLE & MULTI-SELECT)
    // =====================================================

    const activeSelects = new Set();

    function closeAllSelects(exceptInstance = null) {
        activeSelects.forEach((inst) => {
            if (inst !== exceptInstance) inst.close();
        });
    }

    document.addEventListener("click", (event) => {
        if (!event.target.closest(".sselect")) {
            closeAllSelects();
        }
    });

    class SearchableSelect {
        constructor(container, options = {}) {
            this.container = typeof container === "string" ? document.querySelector(container) : container;
            if (!this.container) {
                throw new Error("SearchableSelect container not found");
            }

            this.options = {
                name: options.name || "",
                placeholder: options.placeholder || "Select an option...",
                searchPlaceholder: options.searchPlaceholder || "Search...",
                emptyText: options.emptyText || "No options available",
                noMatchesText: options.noMatchesText || "No matching results",
                multiple: Boolean(options.multiple),
                clearable: options.clearable !== false,
                showSelectAll: options.showSelectAll !== false,
                disabled: Boolean(options.disabled),
                onChange: typeof options.onChange === "function" ? options.onChange : null
            };

            this.items = [];
            this.selectedValues = new Set();
            this.isOpen = false;
            this.isLoading = false;
            this.searchQuery = "";
            this.activeIndex = -1;
            this.listboxId = "sselect-list-" + Math.random().toString(36).slice(2, 9);

            this._renderShell();
            this._bindEvents();
            activeSelects.add(this);
        }

        _renderShell() {
            this.container.classList.add("sselect");
            if (this.options.multiple) this.container.classList.add("sselect-multi");
            if (this.options.disabled) this.container.classList.add("is-disabled");

            this.container.innerHTML = `
                <input type="hidden" class="sselect-hidden" name="${escapeHTML(this.options.name)}" value="">
                <button type="button"
                    class="sselect-trigger"
                    role="combobox"
                    aria-haspopup="listbox"
                    aria-expanded="false"
                    aria-controls="${this.listboxId}"
                    ${this.options.disabled ? "disabled" : ""}>
                    <span class="sselect-value is-placeholder">${escapeHTML(this.options.placeholder)}</span>
                    <span class="sselect-actions">
                        <span class="sselect-clear" role="button" tabindex="-1" title="Clear selection" aria-label="Clear selection" hidden>${ICONS.close}</span>
                        <span class="sselect-arrow">${ICONS.chevronDown}</span>
                    </span>
                </button>
                <div class="sselect-panel" hidden>
                    <div class="sselect-search-wrap">
                        <span class="sselect-search-icon">${ICONS.search}</span>
                        <input type="text" class="sselect-search" placeholder="${escapeHTML(this.options.searchPlaceholder)}" autocomplete="off" aria-label="Search options">
                    </div>
                    ${this.options.multiple && this.options.showSelectAll ? `
                    <div class="sselect-bulk-bar">
                        <button type="button" class="sselect-bulk-btn" data-bulk="all">Select all</button>
                        <button type="button" class="sselect-bulk-btn" data-bulk="none">Clear</button>
                    </div>` : ""}
                    <ul class="sselect-list" id="${this.listboxId}" role="listbox" ${this.options.multiple ? 'aria-multiselectable="true"' : ""}></ul>
                </div>
                ${this.options.multiple ? '<div class="sselect-chips" hidden></div>' : ""}
            `;

            this.hiddenInput = this.container.querySelector(".sselect-hidden");
            this.trigger = this.container.querySelector(".sselect-trigger");
            this.valueEl = this.container.querySelector(".sselect-value");
            this.clearEl = this.container.querySelector(".sselect-clear");
            this.panel = this.container.querySelector(".sselect-panel");
            this.searchInput = this.container.querySelector(".sselect-search");
            this.listEl = this.container.querySelector(".sselect-list");
            this.chipsEl = this.container.querySelector(".sselect-chips");
        }

        _bindEvents() {
            this.trigger.addEventListener("click", (event) => {
                if (event.target.closest(".sselect-clear")) return;
                if (this.options.disabled) return;
                if (this.isOpen) {
                    this.close();
                } else {
                    this.open();
                }
            });

            this.clearEl.addEventListener("click", (event) => {
                event.stopPropagation();
                if (this.options.disabled) return;
                this.clear();
            });

            this.searchInput.addEventListener("input", () => {
                this.searchQuery = this.searchInput.value.trim().toLowerCase();
                this.activeIndex = -1;
                this._renderList();
            });

            this.trigger.addEventListener("keydown", (event) => this._handleKeydown(event));
            this.searchInput.addEventListener("keydown", (event) => this._handleKeydown(event));

            const bulkBar = this.container.querySelector(".sselect-bulk-bar");
            if (bulkBar) {
                bulkBar.addEventListener("click", (event) => {
                    const btn = event.target.closest("[data-bulk]");
                    if (!btn) return;
                    if (btn.dataset.bulk === "all") {
                        this.items.forEach((item) => {
                            if (!item.disabled) this.selectedValues.add(String(item.value));
                        });
                    } else {
                        this.selectedValues.clear();
                    }
                    this._syncValue(true);
                });
            }

            if (this.chipsEl) {
                this.chipsEl.addEventListener("click", (event) => {
                    const removeBtn = event.target.closest("[data-remove-value]");
                    if (!removeBtn || this.options.disabled) return;
                    this.selectedValues.delete(removeBtn.dataset.removeValue);
                    this._syncValue(true);
                });
            }
        }

        _getFilteredItems() {
            if (!this.searchQuery) return this.items;
            return this.items.filter((item) => {
                const haystack = `${item.label || ""} ${item.sublabel || ""} ${item.badge || ""}`.toLowerCase();
                return haystack.includes(this.searchQuery);
            });
        }

        _handleKeydown(event) {
            if (this.options.disabled) return;
            const filtered = this._getFilteredItems().filter((i) => !i.disabled);

            if (event.key === "Escape") {
                if (this.isOpen) {
                    event.preventDefault();
                    this.close();
                    this.trigger.focus();
                }
                return;
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();
                if (!this.isOpen) {
                    this.open();
                    return;
                }
                if (filtered.length) {
                    this.activeIndex = (this.activeIndex + 1) % filtered.length;
                    this._renderList();
                    this._scrollActiveIntoView();
                }
                return;
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();
                if (!this.isOpen || !filtered.length) return;
                this.activeIndex = (this.activeIndex - 1 + filtered.length) % filtered.length;
                this._renderList();
                this._scrollActiveIntoView();
                return;
            }

            if (event.key === "Enter" && this.isOpen) {
                event.preventDefault();
                if (this.activeIndex >= 0 && filtered[this.activeIndex]) {
                    this._toggleItem(String(filtered[this.activeIndex].value));
                } else if (filtered.length === 1) {
                    this._toggleItem(String(filtered[0].value));
                }
            }
        }

        _scrollActiveIntoView() {
            const activeEl = this.listEl.querySelector(".sselect-option.is-active");
            if (activeEl) activeEl.scrollIntoView({ block: "nearest" });
        }

        _toggleItem(val) {
            if (this.options.multiple) {
                if (this.selectedValues.has(val)) {
                    this.selectedValues.delete(val);
                } else {
                    this.selectedValues.add(val);
                }
                this._syncValue(true);
            } else {
                this.selectedValues.clear();
                this.selectedValues.add(val);
                this._syncValue(true);
                this.close();
                this.trigger.focus();
            }
        }

        _renderList() {
            if (this.isLoading) {
                this.listEl.innerHTML = `<li class="sselect-empty"><span class="spinner spinner-sm"></span> Loading options...</li>`;
                return;
            }

            if (!this.items.length) {
                this.listEl.innerHTML = `<li class="sselect-empty">${escapeHTML(this.options.emptyText)}</li>`;
                return;
            }

            const filtered = this._getFilteredItems();
            if (!filtered.length) {
                this.listEl.innerHTML = `<li class="sselect-empty">${escapeHTML(this.options.noMatchesText)}</li>`;
                return;
            }

            let enabledCounter = -1;
            this.listEl.innerHTML = filtered.map((item) => {
                const strVal = String(item.value);
                const isSelected = this.selectedValues.has(strVal);
                const isDisabled = Boolean(item.disabled);
                let isActive = false;
                if (!isDisabled) {
                    enabledCounter++;
                    isActive = enabledCounter === this.activeIndex;
                }

                return `
                    <li class="sselect-option ${isSelected ? "is-selected" : ""} ${isDisabled ? "is-disabled" : ""} ${isActive ? "is-active" : ""}"
                        role="option"
                        data-value="${escapeHTML(strVal)}"
                        aria-selected="${isSelected}"
                        aria-disabled="${isDisabled}">
                        ${this.options.multiple ? `<span class="sselect-check">${isSelected ? ICONS.check : ""}</span>` : ""}
                        <div class="sselect-option-text">
                            <span class="sselect-option-label">${escapeHTML(item.label)}</span>
                            ${item.sublabel ? `<span class="sselect-option-sublabel">${escapeHTML(item.sublabel)}</span>` : ""}
                        </div>
                        ${item.badge ? `<span class="sselect-option-badge">${escapeHTML(item.badge)}</span>` : ""}
                        ${!this.options.multiple && isSelected ? `<span class="sselect-selected-mark">${ICONS.check}</span>` : ""}
                    </li>
                `;
            }).join("");

            this.listEl.querySelectorAll(".sselect-option").forEach((optionEl) => {
                if (optionEl.classList.contains("is-disabled")) return;
                optionEl.addEventListener("click", () => {
                    this._toggleItem(optionEl.dataset.value);
                });
            });
        }

        _syncValue(triggerCallback = false) {
            const selectedItems = this.items.filter((i) => this.selectedValues.has(String(i.value)));

            if (this.options.multiple) {
                this.hiddenInput.value = selectedItems.map((i) => i.value).join(",");
                if (!selectedItems.length) {
                    this.valueEl.textContent = this.options.placeholder;
                    this.valueEl.classList.add("is-placeholder");
                    this.clearEl.hidden = true;
                } else {
                    this.valueEl.textContent = selectedItems.length === 1
                        ? selectedItems[0].label
                        : `${selectedItems.length} selected`;
                    this.valueEl.classList.remove("is-placeholder");
                    this.clearEl.hidden = !this.options.clearable || this.options.disabled;
                }

                if (this.chipsEl) {
                    if (!selectedItems.length) {
                        this.chipsEl.hidden = true;
                        this.chipsEl.innerHTML = "";
                    } else {
                        this.chipsEl.hidden = false;
                        this.chipsEl.innerHTML = selectedItems.map((item) => `
                            <span class="sselect-chip">
                                ${escapeHTML(item.label)}
                                <button type="button" data-remove-value="${escapeHTML(String(item.value))}" aria-label="Remove ${escapeHTML(item.label)}">${ICONS.close}</button>
                            </span>
                        `).join("");
                    }
                }
            } else {
                const chosen = selectedItems[0] || null;
                this.hiddenInput.value = chosen ? String(chosen.value) : "";
                if (!chosen) {
                    this.valueEl.textContent = this.options.placeholder;
                    this.valueEl.classList.add("is-placeholder");
                    this.clearEl.hidden = true;
                } else {
                    this.valueEl.textContent = chosen.label;
                    this.valueEl.classList.remove("is-placeholder");
                    this.clearEl.hidden = !this.options.clearable || this.options.disabled;
                }
            }

            if (this.isOpen) this._renderList();
            if (selectedItems.length > 0) clearFieldError(this.container);

            if (triggerCallback && this.options.onChange) {
                if (this.options.multiple) {
                    this.options.onChange(this.getValues(), this.getSelectedItems());
                } else {
                    this.options.onChange(this.getValue(), this.getSelectedItem());
                }
            }
        }

        open() {
            if (this.options.disabled) return;
            closeAllSelects(this);
            this.isOpen = true;
            this.container.classList.add("is-open");
            this.trigger.setAttribute("aria-expanded", "true");
            this.panel.hidden = false;
            this.searchQuery = "";
            this.searchInput.value = "";
            this.activeIndex = -1;
            this._renderList();
            requestAnimationFrame(() => this.searchInput.focus());
        }

        close() {
            this.isOpen = false;
            this.container.classList.remove("is-open");
            this.trigger.setAttribute("aria-expanded", "false");
            this.panel.hidden = true;
        }

        setItems(items = [], preserveSelection = true) {
            this.items = Array.isArray(items) ? items : [];
            if (preserveSelection) {
                const validValues = new Set(this.items.map((i) => String(i.value)));
                Array.from(this.selectedValues).forEach((val) => {
                    if (!validValues.has(val)) this.selectedValues.delete(val);
                });
            } else {
                this.selectedValues.clear();
            }
            this._syncValue(false);
            return this;
        }

        setValue(value, triggerCallback = false) {
            this.selectedValues.clear();
            if (value !== null && value !== undefined && value !== "") {
                this.selectedValues.add(String(value));
            }
            this._syncValue(triggerCallback);
            return this;
        }

        setValues(values = [], triggerCallback = false) {
            this.selectedValues.clear();
            (values || []).forEach((v) => {
                if (v !== null && v !== undefined && v !== "") {
                    this.selectedValues.add(String(v));
                }
            });
            this._syncValue(triggerCallback);
            return this;
        }

        getValue() {
            const first = Array.from(this.selectedValues)[0];
            return first !== undefined ? first : "";
        }

        getValues() {
            return Array.from(this.selectedValues);
        }

        getSelectedItem() {
            const val = this.getValue();
            return this.items.find((i) => String(i.value) === val) || null;
        }

        getSelectedItems() {
            return this.items.filter((i) => this.selectedValues.has(String(i.value)));
        }

        clear(triggerCallback = true) {
            this.selectedValues.clear();
            this._syncValue(triggerCallback);
            return this;
        }

        setLoading(loading) {
            this.isLoading = Boolean(loading);
            this.container.classList.toggle("is-loading", this.isLoading);
            if (this.isOpen) this._renderList();
            return this;
        }

        setDisabled(disabled) {
            this.options.disabled = Boolean(disabled);
            this.container.classList.toggle("is-disabled", this.options.disabled);
            this.trigger.disabled = this.options.disabled;
            if (this.options.disabled) this.close();
            this._syncValue(false);
            return this;
        }

        setPlaceholder(text) {
            this.options.placeholder = text;
            this._syncValue(false);
            return this;
        }

        destroy() {
            activeSelects.delete(this);
            this.container.innerHTML = "";
        }
    }

    // Export public namespace
    window.UI = {
        escapeHTML,
        formatMoney,
        formatDate,
        todayISO,
        getInitials,
        debounce,
        notify,
        confirmAction,
        renderLoading,
        renderEmptyState,
        renderErrorState,
        setFieldError,
        clearFieldError,
        clearFormErrors,
        SearchableSelect,
        ICONS
    };

})(window);
