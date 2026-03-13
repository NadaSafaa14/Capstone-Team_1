/**
 * Profile page – all data from backend APIs.
 * GET /api/user/profile, /api/user/orders, /api/user/wishlist
 * No user data stored or hardcoded in front-end.
 */
(function () {
  const defaultHeaders = { "Content-Type": "application/json" };
  const fetchOpts = { credentials: "include" };

  async function get(url) {
    const res = await fetch(url, { headers: defaultHeaders, ...fetchOpts });
    if (res.status === 401) {
      window.location.href = "login.html";
      throw new Error("Unauthorized");
    }
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  }

  async function post(url, body) {
    const res = await fetch(url, {
      method: "POST",
      headers: defaultHeaders,
      body: JSON.stringify(body),
      ...fetchOpts
    });
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  }

  function formatCurrency(amount) {
    if (typeof amount !== "number") return "$0.00";
    return amount.toLocaleString("en-US", { style: "currency", currency: "USD" });
  }

  function renderWishlist(items) {
    const container = document.getElementById("profile-wishlist-list");
    const status = document.getElementById("profile-wishlist-status");
    container.innerHTML = "";
    if (!items || items.length === 0) {
      status.textContent = "Your wishlist is empty.";
      return;
    }
    status.textContent = "";
    items.forEach((toy) => {
      const card = document.createElement("a");
      card.href = `index.html#details`;
      card.className = "profile-toy-card";
      card.dataset.id = toy.id;
      const img = document.createElement("img");
      img.src = toy.image || (toy.images && toy.images[0]) || "";
      img.alt = toy.name || "Toy";
      const name = document.createElement("span");
      name.textContent = toy.name || "Toy";
      const price = document.createElement("span");
      price.textContent = typeof toy.price === "number" ? formatCurrency(toy.price) : "";
      card.append(img, name, price);
      card.addEventListener("click", (e) => {
        e.preventDefault();
        window.location.href = `index.html`;
        sessionStorage.setItem("openToyId", toy.id);
      });
      container.appendChild(card);
    });
  }

  function renderOrders(orders) {
    const container = document.getElementById("profile-orders-list");
    const status = document.getElementById("profile-orders-status");
    container.innerHTML = "";
    if (!orders || orders.length === 0) {
      status.textContent = "No orders yet.";
      return;
    }
    status.textContent = "";
    orders.forEach((order) => {
      const row = document.createElement("div");
      row.className = "profile-order-row";
      const id = order.id || order.orderId || "—";
      const date = order.date || order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "—";
      const statusText = order.status || "—";
      const total = order.total != null ? formatCurrency(order.total) : "—";
      row.innerHTML = `<span class="order-id">${id}</span><span class="order-date">${date}</span><span class="order-status">${statusText}</span><span class="order-total">${total}</span>`;
      container.appendChild(row);
    });
  }

  async function load() {
    const nameEl = document.getElementById("profile-name");
    const emailEl = document.getElementById("profile-email");
    const pointsEl = document.getElementById("profile-points");
    const profileStatus = document.getElementById("profile-status");

    try {
      const profile = await get("/api/user/profile");
      nameEl.textContent = profile.fullName || profile.name || "—";
      emailEl.textContent = profile.email || "—";
      pointsEl.textContent = typeof profile.points === "number" ? profile.points : (profile.rewardPoints ?? "—");
      profileStatus.textContent = "";
    } catch (err) {
      if (err.message === "Unauthorized") return;
      profileStatus.textContent = "Could not load profile.";
    }

    try {
      const wishlist = await get("/api/user/wishlist");
      renderWishlist(Array.isArray(wishlist) ? wishlist : []);
    } catch (err) {
      if (err.message === "Unauthorized") return;
      document.getElementById("profile-wishlist-status").textContent = "Could not load wishlist.";
    }

    try {
      const orders = await get("/api/user/orders");
      renderOrders(Array.isArray(orders) ? orders : []);
    } catch (err) {
      if (err.message === "Unauthorized") return;
      document.getElementById("profile-orders-status").textContent = "Could not load orders.";
    }
  }

  const logoutBtn = document.getElementById("profile-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      await post("/api/auth/logout", {}).catch(() => {});
      window.location.href = "index.html";
    });
  }

  load();
})();
