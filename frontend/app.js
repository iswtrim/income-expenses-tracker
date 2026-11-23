const API = "/api/v1";
const authScreen = document.querySelector("#auth-screen");
const appShell = document.querySelector("#app-shell");
const authForm = document.querySelector("#login-form");
const authError = document.querySelector("#auth-error");
let login = localStorage.getItem("money-login");
let wallets = [];
let operations = [];
let toastTimer;

const currencyNames = { rub: "RUB", usd: "USD", eur: "EUR" };
const currencySymbols = { rub: "₽", usd: "$", eur: "€" };
const operationNames = { income: "Пополнение", expense: "Расход", transfer: "Перевод" };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

async function request(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body) headers.set("Content-Type", "application/json");
  if (login) headers.set("Authorization", `Bearer ${login}`);
  const response = await fetch(`${API}${path}`, { ...options, headers });
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    const detail = Array.isArray(result?.detail)
      ? result.detail.map((item) => item.msg).join(", ")
      : result?.detail || `Ошибка запроса (${response.status})`;
    throw new Error(detail);
  }
  return result;
}

function showToast(message, isError = false) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.toggle("error", isError);
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 3500);
}

function formatMoney(value, currency = "rub") {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ` ${currencySymbols[currency] || currency.toUpperCase()}`;
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

function getWallet(id) {
  return wallets.find((wallet) => wallet.id === id);
}

function operationRow(operation) {
  const type = String(operation.type).toLowerCase();
  const wallet = getWallet(operation.wallet_id);
  const sign = type === "income" ? "+" : type === "expense" ? "−" : "";
  return `<div class="operation-row">
    <span class="operation-icon ${escapeHtml(type)}">${type === "income" ? "↙" : type === "expense" ? "↗" : "⇄"}</span>
    <span><span class="operation-title">${escapeHtml(operation.category || operationNames[type] || "Операция")}</span><span class="operation-wallet">${escapeHtml(wallet?.name || "Счёт")}</span></span>
    <span class="operation-date">${escapeHtml(formatDate(operation.created_at))}</span>
    <span class="operation-amount ${escapeHtml(type)}">${sign}${formatMoney(operation.amount, String(operation.currency).toLowerCase())}</span>
  </div>`;
}

function emptyState(message) {
  return `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function walletCard(wallet) {
  const currency = String(wallet.currency).toLowerCase();
  return `<article class="wallet-card">
    <div class="wallet-card-top"><span class="wallet-symbol">${escapeHtml(currencySymbols[currency] || "◉")}</span><span class="currency-badge">${escapeHtml(currencyNames[currency] || currency.toUpperCase())}</span></div>
    <div class="wallet-name" title="${escapeHtml(wallet.name)}">${escapeHtml(wallet.name)}</div>
    <div class="wallet-balance">${formatMoney(wallet.balance, currency)}</div>
    <div class="wallet-id">СЧЁТ № ${escapeHtml(wallet.id)}</div>
  </article>`;
}

function fillWalletSelects() {
  const operationOptions = wallets.map((wallet) =>
    `<option value="${escapeHtml(wallet.name)}">${escapeHtml(wallet.name)} · ${escapeHtml(currencyNames[String(wallet.currency).toLowerCase()] || wallet.currency)}</option>`
  ).join("");

  const transferOptions = wallets.map((wallet) =>
    `<option value="${wallet.id}">${escapeHtml(wallet.name)} · ${escapeHtml(currencyNames[String(wallet.currency).toLowerCase()] || wallet.currency)}</option>`
  ).join("");

  document.querySelector("#operation-wallet").innerHTML =
    operationOptions || '<option value="">Сначала создайте счёт</option>';

  document.querySelector("#transfer-from").innerHTML =
    transferOptions || '<option value="">Нет доступных счетов</option>';

  document.querySelector("#transfer-to").innerHTML =
    transferOptions || '<option value="">Нет доступных счетов</option>';

  document.querySelector("#history-filter").innerHTML =
    '<option value="">Все счета</option>' + wallets.map((wallet) =>
      `<option value="${wallet.id}">${escapeHtml(wallet.name)}</option>`
    ).join("");
}

async function refreshData() {
  const [nextWallets, nextOperations] = await Promise.all([
    request("/wallets"),
    request("/operations"),
  ]);
  wallets = nextWallets;
  operations = nextOperations;
  const balanceElement = document.querySelector("#total-balance");
  try {
    const balance = await request("/balance");
    balanceElement.textContent = formatMoney(balance.total_balance);
  } catch (error) {
    balanceElement.textContent = "Недоступно";
    showToast(`Не удалось загрузить общий баланс: ${error.message}`, true);
  }
  document.querySelector("#wallet-count").textContent = `${wallets.length} ${wallets.length === 1 ? "счёт" : wallets.length > 1 && wallets.length < 5 ? "счёта" : "счетов"}`;
  document.querySelector("#overview-wallets").innerHTML = wallets.length
    ? wallets.slice(0, 3).map(walletCard).join("")
    : emptyState("Пока нет счетов — создайте первый, чтобы начать.");
  document.querySelector("#all-wallets").innerHTML = wallets.length
    ? wallets.map(walletCard).join("")
    : emptyState("Пока нет счетов — создайте первый, чтобы начать.");
  document.querySelector("#overview-operations").innerHTML = operations.length
    ? operations.slice(-5).reverse().map(operationRow).join("")
    : emptyState("Здесь появятся ваши первые операции.");
  fillWalletSelects();
  renderHistory();
}

function renderHistory() {
  const selectedWallet = document.querySelector("#history-filter").value;
  const visibleOperations = selectedWallet
    ? operations.filter((operation) => operation.wallet_id === Number(selectedWallet))
    : operations;
  document.querySelector("#all-operations").innerHTML = visibleOperations.length
    ? visibleOperations.slice().reverse().map(operationRow).join("")
    : emptyState(selectedWallet ? "На этом счёте пока нет операций." : "История операций пока пуста.");
}

function showApp(userLogin) {
  login = userLogin;
  localStorage.setItem("money-login", login);
  authScreen.hidden = true;
  appShell.hidden = false;
  document.querySelector("#user-name").textContent = login;
  document.querySelector("#user-avatar").textContent = [...login][0]?.toLocaleUpperCase("ru-RU") || "Д";
  refreshData().catch((error) => showToast(`Не удалось загрузить данные: ${error.message}`, true));
}

function showLogin() {
  login = null;
  localStorage.removeItem("money-login");
  appShell.hidden = true;
  authScreen.hidden = false;
  authError.textContent = "";
  document.querySelector("#login-input").value = "";
}

async function authenticate(createProfile) {
  const formData = new FormData(authForm);
  const value = String(formData.get("login") || "").trim();
  if (!value) {
    authError.textContent = "Введите логин.";
    return;
  }
  authError.textContent = "";
  const submitButton = authForm.querySelector('[type="submit"]');
  submitButton.disabled = true;
  try {
    if (createProfile) {
      await request("/users", { method: "POST", body: JSON.stringify({ login: value }) });
    } else {
      login = value;
      try {
        await request("/users/me");
      } catch (error) {
        login = null;
        throw error;
      }
    }
    showApp(value);
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
}

function setPage(page) {
  document.querySelectorAll(".page-section").forEach((section) => {
    section.hidden = section.id !== `page-${page}`;
  });
  document.querySelectorAll(".nav-link").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });
  document.querySelector("#page-title").textContent = {
    overview: "Добрый день ✳",
    wallets: "Ваши счета",
    activity: "Доходы и расходы",
  }[page] || "Деньги";
}

authForm.addEventListener("submit", (event) => {
  event.preventDefault();
  authenticate(false);
});
document.querySelector("#create-profile").addEventListener("click", () => authenticate(true));
document.querySelector("#logout-button").addEventListener("click", showLogin);
document.querySelector("#refresh-button").addEventListener("click", () => {
  refreshData().then(() => showToast("Данные обновлены")).catch((error) => showToast(error.message, true));
});
document.querySelector("#history-filter").addEventListener("change", renderHistory);
document.querySelectorAll("[data-page]").forEach((button) => {
  button.addEventListener("click", () => setPage(button.dataset.page));
});

document.querySelector("#wallet-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  const payload = {
    name: String(data.get("name")).trim(),
    initial_balance: Number(data.get("initial_balance")),
    currency: data.get("currency"),
  };

  try {
    await request("/wallets", {
      method: "POST",
      body: JSON.stringify(payload),
    });

    form.reset();
    showToast("Счёт создан");
    await refreshData();
  } catch (error) {
    showToast(error.message, true);
  }
});

document.querySelector("#operation-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  const type = data.get("type");

  const payload = {
    wallet_name: data.get("wallet_name"),
    amount: Number(data.get("amount")),
    description: String(data.get("description") || "").trim() || null,
  };

  try {
    await request(`/operations/${type}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });

    form.reset();
    showToast(type === "income" ? "Доход записан" : "Расход записан");
    await refreshData();
  } catch (error) {
    showToast(error.message, true);
  }
});

document.querySelector("#transfer-form").addEventListener("submit", async (event) => {
  event.preventDefault();

  const form = event.currentTarget;
  const data = new FormData(form);

  try {
    await request("/operations/transfer", {
      method: "POST",
      body: JSON.stringify({
        from_wallet_id: Number(data.get("from_wallet_id")),
        to_wallet_id: Number(data.get("to_wallet_id")),
        amount: Number(data.get("amount")),
      }),
    });

    form.reset();
    showToast("Перевод выполнен");
    await refreshData();
  } catch (error) {
    showToast(error.message, true);
  }
});

if (login) {
  request("/users/me").then((user) => showApp(user.login)).catch(showLogin);
}
