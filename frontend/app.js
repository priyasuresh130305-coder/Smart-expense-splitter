const $ = (id) => document.getElementById(id);
let API_BASE = localStorage.getItem("sespApiBase") || "http://localhost:8080";
$("api-base").value = API_BASE;

function notify(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}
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
function errorMessage(error) {
  return error?.message || "Something went wrong. Check the backend and try again.";
}
async function apiRequest(path, method = "GET", body = null) {
  const options = { method, headers: {} };
  if (body !== null) {
    options.headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, options);
  } catch (e) {
    throw new Error("Cannot connect to the backend. Make sure Spring Boot is running at " + API_BASE + ". If the browser reports a CORS error, add the CORS configuration described in README.md.");
  }
  const text = await response.text();
  let data = text;
  try { data = text ? JSON.parse(text) : (response.statusText || "No response body"); } catch {}
  if (!response.ok) {
    const detail = typeof data === "object" ? (data.message || data.error || JSON.stringify(data)) : data;
    throw new Error(`HTTP ${response.status}: ${detail || response.statusText}`);
  }
  return data;
}

$("save-api").addEventListener("click", () => {
  API_BASE = $("api-base").value.trim().replace(/\/+$/, "");
  localStorage.setItem("sespApiBase", API_BASE);
  notify("Backend URL saved.");
  checkConnection();
});

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-link").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    button.classList.add("active");
    $(button.dataset.view).classList.add("active");
    $("page-title").textContent = button.querySelector("span").textContent;
  });
});

function formToObject(form) {
  const data = {};
  for (const [key, value] of new FormData(form).entries()) {
    const numeric = ["amount", "groupId", "createdByUserId", "paidByUserId", "receivedByUserId", "userId", "expenseId"];
    data[key] = numeric.includes(key) ? Number(value) : value;
  }
  return data;
}
document.querySelectorAll("form[data-endpoint]").forEach(form => {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const output = form.dataset.output;
    const submit = form.querySelector("button[type='submit']") || form.querySelector("button");
    submit.disabled = true;
    submit.textContent = "Sending...";
    try {
      const result = await apiRequest(form.dataset.endpoint, form.dataset.method, formToObject(form));
      showResult(output, result);
      notify("Request completed successfully.");
      form.reset();
    } catch (error) {
      showResult(output, errorMessage(error));
      notify("Request failed. See the response box.");
    } finally {
      submit.disabled = false;
      submit.textContent = submit.dataset.originalText || "Submit";
    }
  });
  const button = form.querySelector("button");
  button.dataset.originalText = button.textContent;
});

async function load(path, outputId) {
  try {
    const result = await apiRequest(path);
    showResult(outputId, result);
    notify("Data loaded.");
  } catch (error) {
    showResult(outputId, errorMessage(error));
    notify("Could not load data.");
  }
}
$("load-groups").addEventListener("click", () => load("/api/groups", "groups-output"));
$("load-group-one").addEventListener("click", () => {
  const id = $("group-lookup-id").value;
  if (!id) return notify("Enter a group ID first.");
  load(`/api/groups/${encodeURIComponent(id)}`, "groups-output");
});
$("load-members").addEventListener("click", () => {
  const id = $("members-group-id").value;
  if (!id) return notify("Enter a group ID first.");
  load(`/api/group-members/group/${encodeURIComponent(id)}`, "members-output");
});
$("load-expenses").addEventListener("click", () => {
  const id = $("expenses-group-id").value;
  if (!id) return notify("Enter a group ID first.");
  load(`/api/expenses/group/${encodeURIComponent(id)}`, "expenses-output");
});
$("load-splits").addEventListener("click", () => {
  const id = $("split-expense-id").value;
  if (!id) return notify("Enter an expense ID first.");
  load(`/api/expense-splits/expense/${encodeURIComponent(id)}`, "splits-output");
});
$("load-balances").addEventListener("click", () => {
  const id = $("balance-group-id").value;
  if (!id) return notify("Enter a group ID first.");
  load(`/api/balances/group/${encodeURIComponent(id)}`, "balances-output");
});
$("load-payments").addEventListener("click", () => {
  const id = $("payments-group-id").value;
  if (!id) return notify("Enter a group ID first.");
  load(`/api/payments/group/${encodeURIComponent(id)}`, "payments-output");
});

async function checkConnection() {
  $("connection-label").textContent = "Checking...";
  $("dash-status").textContent = "Checking...";
  try {
    // The groups endpoint is used as a simple reachability check.
    await apiRequest("/api/groups");
    $("connection-label").textContent = "Connected";
    $("dash-status").textContent = "Connected";
    $("dash-group").textContent = "Ready";
    $("dash-group-id").textContent = "Select a group";
  } catch (error) {
    $("connection-label").textContent = "Not connected";
    $("dash-status").textContent = "Not connected";
    $("dash-group").textContent = "—";
    $("dash-group-id").textContent = "—";
  }
}
checkConnection();
