// Simple namespacing to keep structure clean and backend-ready
const Api = (() => {
  const defaultHeaders = {
    "Content-Type": "application/json"
  };

  const fetchOpts = { credentials: "include" };

  async function get(url) {
    const res = await fetch(url, { headers: defaultHeaders, ...fetchOpts });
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

  return {
    // Toys
    fetchToys() {
      // Expected JSON shape:
      // [{ id, name, price, ageRange, shortDescription, description, category, isPopular, isNew, isEducational, image, images[], skills[], benefits[] }, ...]
      return get("/api/toys");
    },
    fetchToyById(id) {
      return get(`/api/toys/${encodeURIComponent(id)}`);
    },
    // Quiz recommendations
    fetchRecommendations(payload) {
      // Expected JSON: { recommendations: [toy, toy, ...] }
      return post("/api/recommendations", payload);
    },
    // Rewards
    fetchRewards() {
      // Expected JSON: { points, tier, message }
      return get("/api/rewards");
    },
    // Articles
    fetchArticles() {
      // Expected JSON: [{ id, title, excerpt, publishedAt, readTime }, ...]
      return get("/api/articles");
    },
    // Cart sync (optional, can be wired to backend later)
    syncCart(cart) {
      // BACKEND INTEGRATION:
      // POST the entire cart to /api/cart so backend can persist user cart.
      return post("/api/cart", { items: cart }).catch(() => {});
    },
    // Notifications (new toys, special offers) – BACKEND: GET /api/notifications
    fetchNotifications() {
      // Expected JSON: [{ id, title, message, type?, createdAt }, ...]
      return get("/api/notifications").catch(() => []);
    },
    trackOrder(orderId, email) {
      return post("/api/orders/track", { orderId, email });
    },
    // Auth – no user data stored in front-end; backend uses session/token
    login(email, password) {
      return post("/api/auth/login", { email, password });
    },
    signup(fullName, email, password) {
      return post("/api/auth/signup", { fullName, email, password });
    },
    logout() {
      return post("/api/auth/logout", {}).catch(() => {});
    },
    getProfile() {
      return get("/api/user/profile");
    },
    getProfileOrders() {
      return get("/api/user/orders");
    },
    getProfileWishlist() {
      return get("/api/user/wishlist");
    }
  };
})();

const State = (() => {
  let allToys = [];
  let filteredToys = [];
  let cart = [];
  let wishlist = [];
  let currentToyId = null;

  return {
    getAllToys: () => allToys,
    setAllToys: toys => {
      allToys = Array.isArray(toys) ? toys : [];
      filteredToys = allToys.slice();
    },
    getFilteredToys: () => filteredToys,
    setFilteredToys: toys => {
      filteredToys = Array.isArray(toys) ? toys : [];
    },
    getCart: () => cart,
    setCart: newCart => {
      cart = Array.isArray(newCart) ? newCart : [];
    },
    getWishlist: () => wishlist,
    setWishlist: list => {
      wishlist = Array.isArray(list) ? list : [];
    },
    getCurrentToyId: () => currentToyId,
    setCurrentToyId: id => {
      currentToyId = id;
    }
  };
})();

const UI = (() => {
  const selectors = {
    sections: document.querySelectorAll(".page-section"),
    navButtons: document.querySelectorAll(".main-nav button, .hero-cta button"),
    year: document.getElementById("year"),
    globalSearch: document.getElementById("global-search"),

    // Home highlights & notifications
    popularContainer: document.getElementById("popular-toys"),
    educationalContainer: document.getElementById("educational-toys"),
    newArrivalsContainer: document.getElementById("new-arrivals"),
    notificationsList: document.getElementById("notifications-list"),
    notificationsStatus: document.getElementById("notifications-status"),

    // Catalog
    catalogContainer: document.getElementById("toy-catalog"),
    catalogStatus: document.getElementById("catalog-status"),
    ageFilter: document.getElementById("ageFilter"),
    searchInput: document.getElementById("searchInput"),

    // Details
    detailsSection: document.getElementById("details"),
    toyDetails: document.getElementById("toy-details"),
    detailsStatus: document.getElementById("details-status"),
    backToCatalog: document.getElementById("back-to-catalog"),

    // Quiz
    quizForm: document.getElementById("toy-finder-form"),
    quizRecommendations: document.getElementById("quiz-recommendations"),
    quizStatus: document.getElementById("quiz-status"),

    // Cart
    cartItems: document.getElementById("cart-items"),
    cartItemsCount: document.getElementById("cart-items-count"),
    cartTotalPrice: document.getElementById("cart-total-price"),
    cartCheckoutBtn: document.getElementById("cart-checkout-btn"),
    cartStatus: document.getElementById("cart-status"),

    // Rewards
    rewardsPoints: document.getElementById("reward-points"),
    rewardsTier: document.getElementById("reward-tier"),
    rewardsMessage: document.getElementById("reward-message"),
    rewardsStatus: document.getElementById("rewards-status"),

    // Articles
    articlesContainer: document.getElementById("articles"),
    articlesStatus: document.getElementById("articles-status"),

    // Wishlist
    wishlistItems: document.getElementById("wishlist-items"),
    wishlistStatus: document.getElementById("wishlist-status"),

    // Order tracking
    orderTrackingForm: document.getElementById("order-tracking-form"),
    orderTrackingResult: document.getElementById("order-tracking-result"),
    orderTrackingStatus: document.getElementById("order-tracking-status")
  };

  function setYear() {
    if (selectors.year) {
      selectors.year.textContent = new Date().getFullYear();
    }
  }

  function switchSection(sectionId) {
    selectors.sections.forEach(sec => {
      sec.classList.toggle("active", sec.id === sectionId);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function attachNavHandlers() {
    selectors.navButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.section;
        if (target) {
          switchSection(target);
          if (target === "catalog" && selectors.globalSearch) selectors.searchInput.value = selectors.globalSearch.value;
          if (target === "wishlist") Wishlist.render();
        }
      });
    });
    const logoLink = document.querySelector(".logo[data-section]");
    if (logoLink) {
      logoLink.addEventListener("click", e => {
        e.preventDefault();
        switchSection(logoLink.dataset.section);
      });
    }
    if (selectors.globalSearch) {
      selectors.globalSearch.addEventListener("input", () => {
        if (selectors.searchInput) selectors.searchInput.value = selectors.globalSearch.value;
        switchSection("catalog");
        Catalog.applyFilters();
      });
    }
  }

  function formatCurrency(amount) {
    if (typeof amount !== "number") return "$0.00";
    return amount.toLocaleString("en-US", {
      style: "currency",
      currency: "USD"
    });
  }

  function createToyCard(toy, { compact = false, showWishlist = false } = {}) {
    const card = document.createElement("article");
    card.className = "toy-card";
    card.dataset.id = toy.id;

    const imgWrapper = document.createElement("div");
    imgWrapper.className = "toy-card-img-wrapper";

    const img = document.createElement("img");
    img.className = "toy-card-img";
    img.alt = toy.name || "Toy image";
    img.src = toy.image || (Array.isArray(toy.images) && toy.images[0]) || "";
    imgWrapper.appendChild(img);

    if (showWishlist) {
      const wishlistBtn = document.createElement("button");
      wishlistBtn.type = "button";
      wishlistBtn.className = "toy-card-wishlist";
      wishlistBtn.setAttribute("aria-label", "Add to wishlist");
      wishlistBtn.innerHTML = State.getWishlist().some(w => w.id === toy.id) ? "&#9829;" : "&#9825;";
      wishlistBtn.addEventListener("click", e => {
        e.stopPropagation();
        Wishlist.toggle(toy);
        wishlistBtn.innerHTML = State.getWishlist().some(w => w.id === toy.id) ? "&#9829;" : "&#9825;";
      });
      imgWrapper.appendChild(wishlistBtn);
    }

    const body = document.createElement("div");
    body.className = "toy-card-body";

    const name = document.createElement("h3");
    name.className = "toy-card-name";
    name.textContent = toy.name || "Toy";

    const age = document.createElement("div");
    age.className = "toy-card-age";
    age.textContent = toy.ageRange ? `Age: ${toy.ageRange}` : "";

    const price = document.createElement("div");
    price.className = "toy-card-price";
    price.textContent = typeof toy.price === "number" ? formatCurrency(toy.price) : "";

    const desc = document.createElement("p");
    desc.className = "toy-card-desc";
    desc.textContent = toy.shortDescription || toy.description || "";

    body.append(name, age, price);
    if (!compact) body.appendChild(desc);

    card.append(imgWrapper, body);
    return card;
  }

  function renderCatalog(toys) {
    selectors.catalogContainer.innerHTML = "";
    if (!toys || toys.length === 0) {
      selectors.catalogStatus.textContent = "No toys found. Adjust your filters or try again later.";
      return;
    }
    selectors.catalogStatus.textContent = "";
    toys.forEach(toy => {
      const card = createToyCard(toy, { showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      selectors.catalogContainer.appendChild(card);
    });
  }

  function renderHighlights(toys) {
    const { popularContainer, educationalContainer, newArrivalsContainer } = selectors;
    popularContainer.innerHTML = "";
    educationalContainer.innerHTML = "";
    newArrivalsContainer.innerHTML = "";

    const popular = toys.filter(t => t.isPopular);
    const educational = toys.filter(t => t.isEducational);
    const recent = toys.filter(t => t.isNew);

    const limit = 4;
    popular.slice(0, limit).forEach(toy => {
      const card = createToyCard(toy, { compact: true, showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      popularContainer.appendChild(card);
    });
    educational.slice(0, limit).forEach(toy => {
      const card = createToyCard(toy, { compact: true, showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      educationalContainer.appendChild(card);
    });
    recent.slice(0, limit).forEach(toy => {
      const card = createToyCard(toy, { compact: true, showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      newArrivalsContainer.appendChild(card);
    });
  }

  function renderToyDetails(toy) {
    selectors.toyDetails.innerHTML = "";
    selectors.detailsStatus.textContent = "";

    const wrapper = document.createElement("div");
    wrapper.className = "toy-details";

    const imagesSection = document.createElement("div");
    imagesSection.className = "toy-details-images";

    const allImages = [];
    if (Array.isArray(toy.images) && toy.images.length > 0) {
      allImages.push(...toy.images);
    } else if (toy.image) {
      allImages.push(toy.image);
    }

    const mainImg = document.createElement("img");
    mainImg.className = "toy-details-main-img";
    mainImg.alt = toy.name || "Toy image";
    mainImg.src = allImages[0] || "";

    const thumbs = document.createElement("div");
    thumbs.className = "toy-details-thumbs";

    allImages.forEach((src, idx) => {
      const thumb = document.createElement("img");
      thumb.className = "toy-details-thumb" + (idx === 0 ? " active" : "");
      thumb.src = src;
      thumb.alt = `Image ${idx + 1} of ${toy.name || "toy"}`;
      thumb.addEventListener("click", () => {
        mainImg.src = src;
        document.querySelectorAll(".toy-details-thumb").forEach(el => el.classList.remove("active"));
        thumb.classList.add("active");
      });
      thumbs.appendChild(thumb);
    });

    imagesSection.append(mainImg, thumbs);

    const info = document.createElement("div");
    info.className = "toy-details-info";

    const title = document.createElement("h3");
    title.textContent = toy.name || "Toy";

    const price = document.createElement("div");
    price.className = "toy-details-price";
    price.textContent = typeof toy.price === "number" ? formatCurrency(toy.price) : "";

    const meta = document.createElement("div");
    meta.className = "toy-details-meta";

    if (toy.ageRange) {
      const age = document.createElement("span");
      age.className = "badge badge-age";
      age.textContent = toy.ageRange;
      meta.appendChild(age);
    }

    if (Array.isArray(toy.skills)) {
      toy.skills.forEach(skill => {
        const sk = document.createElement("span");
        sk.className = "badge badge-skill";
        sk.textContent = skill;
        meta.appendChild(sk);
      });
    }

    const desc = document.createElement("p");
    desc.textContent = toy.description || toy.shortDescription || "";

    const benefitsList = document.createElement("ul");
    benefitsList.className = "toy-details-benefits";
    if (Array.isArray(toy.benefits) && toy.benefits.length > 0) {
      toy.benefits.forEach(b => {
        const li = document.createElement("li");
        li.textContent = b;
        benefitsList.appendChild(li);
      });
    }

    const addBtn = document.createElement("button");
    addBtn.className = "primary";
    addBtn.textContent = "Add to Cart";
    addBtn.addEventListener("click", () => Cart.addItem(toy));

    const wishlistBtn = document.createElement("button");
    wishlistBtn.type = "button";
    wishlistBtn.className = "secondary toy-details-wishlist";
    wishlistBtn.innerHTML = State.getWishlist().some(w => w.id === toy.id) ? "&#9829; Remove from Wishlist" : "&#9825; Add to Wishlist";
    wishlistBtn.addEventListener("click", () => {
      Wishlist.toggle(toy);
      wishlistBtn.innerHTML = State.getWishlist().some(w => w.id === toy.id) ? "&#9829; Remove from Wishlist" : "&#9825; Add to Wishlist";
    });

    info.append(title, price, meta, desc);
    if (benefitsList.childElementCount > 0) info.appendChild(benefitsList);
    info.append(addBtn, wishlistBtn);

    wrapper.append(imagesSection, info);

    const videos = Array.isArray(toy.videos) ? toy.videos : [];
    if (videos.length > 0) {
      const videoSection = document.createElement("div");
      videoSection.className = "toy-details-videos";
      const videoHeading = document.createElement("h4");
      videoHeading.textContent = "Support videos";
      videoSection.appendChild(videoHeading);
      videos.forEach(v => {
        const src = typeof v === "string" ? v : (v && v.src);
        if (!src) return;
        const video = document.createElement("video");
        video.controls = true;
        video.src = src;
        if (v && v.title) video.title = v.title;
        videoSection.appendChild(video);
      });
      wrapper.appendChild(videoSection);
    }

    selectors.toyDetails.appendChild(wrapper);
  }

  function renderQuizRecommendations(toys) {
    selectors.quizRecommendations.innerHTML = "";
    if (!toys || toys.length === 0) {
      selectors.quizStatus.textContent = "No recommendations found. Try adjusting your answers.";
      return;
    }
    selectors.quizStatus.textContent = "";
    toys.forEach(toy => {
      const card = createToyCard(toy, { compact: true, showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      selectors.quizRecommendations.appendChild(card);
    });
  }

  function renderCart(cart) {
    selectors.cartItems.innerHTML = "";
    let total = 0;
    let count = 0;

    if (!cart || cart.length === 0) {
      selectors.cartItems.innerHTML = "<p>Your cart is empty.</p>";
      selectors.cartItemsCount.textContent = "0";
      selectors.cartTotalPrice.textContent = formatCurrency(0);
      selectors.cartCheckoutBtn.disabled = true;
      return;
    }

    cart.forEach(item => {
      const lineTotal = (item.price || 0) * (item.quantity || 1);
      total += lineTotal;
      count += item.quantity || 1;

      const row = document.createElement("div");
      row.className = "cart-item";
      row.dataset.id = item.id;

      const main = document.createElement("div");
      main.className = "cart-item-main";

      const img = document.createElement("img");
      img.className = "cart-item-img";
      img.src = item.image || "";
      img.alt = item.name || "Toy image";

      const info = document.createElement("div");
      const title = document.createElement("div");
      title.className = "cart-item-title";
      title.textContent = item.name || "Toy";

      const age = document.createElement("div");
      age.className = "cart-item-age";
      age.textContent = item.ageRange ? `Age: ${item.ageRange}` : "";

      info.append(title, age);
      main.append(img, info);

      const actions = document.createElement("div");
      actions.className = "cart-item-actions";

      const qty = document.createElement("div");
      qty.className = "cart-qty";

      const minus = document.createElement("button");
      minus.textContent = "–";
      minus.addEventListener("click", () => Cart.updateQuantity(item.id, (item.quantity || 1) - 1));

      const qtyVal = document.createElement("span");
      qtyVal.textContent = item.quantity || 1;

      const plus = document.createElement("button");
      plus.textContent = "+";
      plus.addEventListener("click", () => Cart.updateQuantity(item.id, (item.quantity || 1) + 1));

      qty.append(minus, qtyVal, plus);

      const price = document.createElement("div");
      price.className = "cart-item-price";
      price.textContent = formatCurrency(lineTotal);

      const remove = document.createElement("button");
      remove.className = "cart-remove";
      remove.textContent = "Remove";
      remove.addEventListener("click", () => Cart.removeItem(item.id));

      actions.append(qty, price, remove);

      row.append(main, actions);
      selectors.cartItems.appendChild(row);
    });

    selectors.cartItemsCount.textContent = String(count);
    selectors.cartTotalPrice.textContent = formatCurrency(total);
    selectors.cartCheckoutBtn.disabled = false;
  }

  function renderRewards(data) {
    selectors.rewardsPoints.textContent = typeof data.points === "number" ? data.points : "--";
    selectors.rewardsTier.textContent = data.tier || "--";
    selectors.rewardsMessage.textContent = data.message || "";
    selectors.rewardsStatus.textContent = "";
  }

  function renderArticles(articles) {
    selectors.articlesContainer.innerHTML = "";
    if (!articles || articles.length === 0) {
      selectors.articlesStatus.textContent = "No articles available right now. Please check back soon.";
      return;
    }
    selectors.articlesStatus.textContent = "";
    articles.forEach(article => {
      const card = document.createElement("article");
      card.className = "article-card";
      const title = document.createElement("h3");
      title.textContent = article.title || "Article";
      const meta = document.createElement("div");
      meta.className = "article-meta";
      const parts = [];
      if (article.publishedAt) parts.push(new Date(article.publishedAt).toLocaleDateString());
      if (article.readTime) parts.push(`${article.readTime} min read`);
      meta.textContent = parts.join(" • ");
      const body = document.createElement("p");
      body.textContent = article.excerpt || "";
      card.append(title, meta, body);
      selectors.articlesContainer.appendChild(card);
    });
  }

  function renderWishlist(wishlistToys) {
    selectors.wishlistItems.innerHTML = "";
    if (!wishlistToys || wishlistToys.length === 0) {
      selectors.wishlistStatus.textContent = "Your wishlist is empty. Save favorites from the catalog or toy details.";
      return;
    }
    selectors.wishlistStatus.textContent = "";
    wishlistToys.forEach(toy => {
      const card = createToyCard(toy, { showWishlist: true });
      card.addEventListener("click", () => Router.openToyDetails(toy.id));
      selectors.wishlistItems.appendChild(card);
    });
  }

  function renderNotifications(notifications) {
    selectors.notificationsList.innerHTML = "";
    if (!notifications || notifications.length === 0) {
      selectors.notificationsStatus.textContent = "";
      return;
    }
    selectors.notificationsStatus.textContent = "";
    notifications.forEach(n => {
      const item = document.createElement("div");
      item.className = "notification-item";
      const title = document.createElement("strong");
      title.textContent = n.title || "Update";
      const msg = document.createElement("span");
      msg.textContent = n.message ? ` – ${n.message}` : "";
      item.append(title, msg);
      selectors.notificationsList.appendChild(item);
    });
  }

  function renderOrderTrackingResult(data) {
    const el = selectors.orderTrackingResult;
    el.innerHTML = "";
    if (!data) return;
    if (data.error) {
      el.textContent = data.error;
      return;
    }
    const frag = document.createDocumentFragment();
    const status = document.createElement("p");
    status.innerHTML = `<strong>Status:</strong> ${data.status || "—"}`;
    frag.appendChild(status);
    if (data.estimatedDelivery) {
      const est = document.createElement("p");
      est.innerHTML = `<strong>Estimated delivery:</strong> ${data.estimatedDelivery}`;
      frag.appendChild(est);
    }
    if (data.steps && data.steps.length) {
      const steps = document.createElement("ul");
      data.steps.forEach(s => {
        const li = document.createElement("li");
        li.textContent = typeof s === "string" ? s : (s.label || s);
        steps.appendChild(li);
      });
      frag.appendChild(steps);
    }
    el.appendChild(frag);
  }

  return {
    selectors,
    setYear,
    attachNavHandlers,
    switchSection,
    renderCatalog,
    renderHighlights,
    renderToyDetails,
    renderQuizRecommendations,
    renderCart,
    renderRewards,
    renderArticles,
    renderWishlist,
    renderNotifications,
    renderOrderTrackingResult
  };
})();

const Catalog = (() => {
  function applyFilters() {
    const all = State.getAllToys();
    const ageValue = UI.selectors.ageFilter.value;
    const searchText = UI.selectors.searchInput.value.trim().toLowerCase();

    let result = all.slice();

    if (ageValue) {
      result = result.filter(toy => toy.ageRange && toy.ageRange === ageValue);
    }

    if (searchText) {
      result = result.filter(toy => {
        const haystack =
          (toy.name || "") +
          " " +
          (toy.shortDescription || "") +
          " " +
          (toy.description || "") +
          " " +
          (Array.isArray(toy.skills) ? toy.skills.join(" ") : "");
        return haystack.toLowerCase().includes(searchText);
      });
    }

    State.setFilteredToys(result);
    UI.renderCatalog(result);
  }

  async function loadToys() {
    UI.selectors.catalogStatus.textContent = "Loading toys...";
    try {
      const toys = await Api.fetchToys();
      State.setAllToys(toys);
      applyFilters();
      UI.renderHighlights(toys);
    } catch (err) {
      console.error(err);
      UI.selectors.catalogStatus.textContent =
        "We couldn't load toys right now. Please ensure the /api/toys backend is running.";
    }
  }

  function initFilters() {
    UI.selectors.ageFilter.addEventListener("change", applyFilters);
    UI.selectors.searchInput.addEventListener("input", () => {
      // Simple debounce can be added later if needed.
      applyFilters();
    });
  }

  return {
    loadToys,
    initFilters,
    applyFilters
  };
})();

const Details = (() => {
  async function loadToyDetails(id) {
    UI.selectors.toyDetails.innerHTML = "";
    UI.selectors.detailsStatus.textContent = "Loading toy details...";
    try {
      const toy = await Api.fetchToyById(id);
      State.setCurrentToyId(toy.id);
      UI.renderToyDetails(toy);
      UI.selectors.detailsStatus.textContent = "";
    } catch (err) {
      console.error(err);
      UI.selectors.detailsStatus.textContent =
        "We couldn't load this toy. Please ensure the /api/toys/{id} backend is available.";
    }
  }

  function init() {
    UI.selectors.backToCatalog.addEventListener("click", () => {
      UI.switchSection("catalog");
    });
  }

  return {
    loadToyDetails,
    init
  };
})();

const Quiz = (() => {
  function gatherFormData(form) {
    const age = form.age.value;
    const interests = Array.from(form.querySelectorAll("input[name='interests']:checked")).map(
      i => i.value
    );
    const skills = Array.from(form.querySelectorAll("input[name='skills']:checked")).map(
      s => s.value
    );

    return { age, interests, skills };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    UI.selectors.quizStatus.textContent = "Finding toys that match your child...";
    UI.selectors.quizRecommendations.innerHTML = "";

    const payload = gatherFormData(event.target);

    try {
      const res = await Api.fetchRecommendations(payload);
      const toys = res && Array.isArray(res.recommendations) ? res.recommendations : [];
      UI.renderQuizRecommendations(toys);
    } catch (err) {
      console.error(err);
      UI.selectors.quizStatus.textContent =
        "We couldn't fetch recommendations. Please ensure the /api/recommendations backend is running.";
    }
  }

  function init() {
    UI.selectors.quizForm.addEventListener("submit", handleSubmit);
  }

  return {
    init
  };
})();

const Cart = (() => {
  function findItemIndex(id) {
    const cart = State.getCart();
    return cart.findIndex(item => item.id === id);
  }

  function addItem(toy) {
    const cart = State.getCart().slice();
    const idx = findItemIndex(toy.id);
    if (idx === -1) {
      cart.push({
        id: toy.id,
        name: toy.name,
        price: toy.price,
        ageRange: toy.ageRange,
        image: toy.image || (Array.isArray(toy.images) && toy.images[0]) || "",
        quantity: 1
      });
    } else {
      cart[idx].quantity += 1;
    }
    State.setCart(cart);
    UI.renderCart(cart);
    Api.syncCart(cart); // Optional backend sync
    UI.switchSection("cart");
  }

  function updateQuantity(id, qty) {
    const cart = State.getCart().slice();
    const idx = findItemIndex(id);
    if (idx === -1) return;
    if (qty <= 0) {
      cart.splice(idx, 1);
    } else {
      cart[idx].quantity = qty;
    }
    State.setCart(cart);
    UI.renderCart(cart);
    Api.syncCart(cart);
  }

  function removeItem(id) {
    const cart = State.getCart().slice();
    const idx = findItemIndex(id);
    if (idx === -1) return;
    cart.splice(idx, 1);
    State.setCart(cart);
    UI.renderCart(cart);
    Api.syncCart(cart);
  }

  function init() {
    UI.renderCart(State.getCart());
    UI.selectors.cartCheckoutBtn.addEventListener("click", () => {
      // BACKEND INTEGRATION:
      // Wire this button to your checkout flow (e.g., navigate to /checkout or call a payment API).
      UI.selectors.cartStatus.textContent =
        "Checkout is not connected yet. Integrate this button with your backend checkout flow.";
    });
  }

  return {
    init,
    addItem,
    updateQuantity,
    removeItem
  };
})();

const Rewards = (() => {
  async function loadRewards() {
    UI.selectors.rewardsStatus.textContent = "Loading your rewards...";
    try {
      const data = await Api.fetchRewards();
      UI.renderRewards(data || {});
    } catch (err) {
      console.error(err);
      UI.selectors.rewardsStatus.textContent =
        "We couldn't load your rewards. Please ensure the rewards backend is available.";
    }
  }

  return {
    loadRewards
  };
})();

const Articles = (() => {
  async function loadArticles() {
    UI.selectors.articlesStatus.textContent = "Loading parenting tips...";
    try {
      const articles = await Api.fetchArticles();
      UI.renderArticles(Array.isArray(articles) ? articles : []);
    } catch (err) {
      console.error(err);
      UI.selectors.articlesStatus.textContent =
        "We couldn't load articles. Please ensure the /api/articles backend is running.";
    }
  }

  return {
    loadArticles
  };
})();

const Wishlist = (() => {
  function add(toy) {
    const list = State.getWishlist().slice();
    if (list.some(w => w.id === toy.id)) return;
    list.push(toy);
    State.setWishlist(list);
  }

  function remove(toyId) {
    State.setWishlist(State.getWishlist().filter(w => w.id !== toyId));
  }

  function toggle(toy) {
    const list = State.getWishlist();
    if (list.some(w => w.id === toy.id)) remove(toy.id);
    else add(toy);
    render();
  }

  function render() {
    UI.renderWishlist(State.getWishlist());
  }

  return { add, remove, toggle, render };
})();

const Notifications = (() => {
  async function load() {
    try {
      const list = await Api.fetchNotifications();
      UI.renderNotifications(Array.isArray(list) ? list : []);
    } catch {
      UI.renderNotifications([]);
    }
  }

  return { load };
})();

const OrderTracking = (() => {
  function init() {
    if (!UI.selectors.orderTrackingForm) return;
    UI.selectors.orderTrackingForm.addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.target;
      const orderId = form.orderId.value.trim();
      const email = form.email.value.trim();
      UI.selectors.orderTrackingStatus.textContent = "Checking status...";
      UI.selectors.orderTrackingResult.innerHTML = "";
      try {
        const data = await Api.trackOrder(orderId, email);
        UI.renderOrderTrackingResult(data);
        UI.selectors.orderTrackingStatus.textContent = "";
      } catch (err) {
        console.error(err);
        UI.renderOrderTrackingResult({ error: "We couldn't find this order. Check your order ID and email, or try again later." });
        UI.selectors.orderTrackingStatus.textContent = "";
      }
    });
  }

  return { init };
})();

const Router = (() => {
  function openToyDetails(id) {
    if (!id) return;
    UI.switchSection("details");
    Details.loadToyDetails(id);
  }

  return {
    openToyDetails
  };
})();

const Auth = (() => {
  const authNav = document.getElementById("auth-nav");

  function renderLoggedOut() {
    if (!authNav) return;
    authNav.innerHTML = "";
    const loginLink = document.createElement("a");
    loginLink.href = "login.html";
    loginLink.className = "auth-link";
    loginLink.textContent = "Login";
    const signupLink = document.createElement("a");
    signupLink.href = "signup.html";
    signupLink.className = "auth-link auth-link-primary";
    signupLink.textContent = "Sign Up";
    authNav.append(loginLink, signupLink);
  }

  function renderLoggedIn(profile) {
    if (!authNav) return;
    const name = profile.fullName || profile.name || profile.email || "User";
    authNav.innerHTML = "";
    const greeting = document.createElement("span");
    greeting.className = "auth-greeting";
    greeting.textContent = `Hello, ${name}`;
    const profileLink = document.createElement("a");
    profileLink.href = "profile.html";
    profileLink.className = "auth-link";
    profileLink.textContent = "Profile";
    const logoutBtn = document.createElement("button");
    logoutBtn.type = "button";
    logoutBtn.className = "auth-link auth-logout";
    logoutBtn.textContent = "Logout";
    logoutBtn.addEventListener("click", async () => {
      await Api.logout();
      window.location.href = "index.html";
    });
    authNav.append(greeting, profileLink, logoutBtn);
  }

  async function init() {
    if (!authNav) return;
    try {
      const profile = await Api.getProfile();
      if (profile && (profile.email || profile.fullName || profile.name)) {
        renderLoggedIn(profile);
      } else {
        renderLoggedOut();
      }
    } catch {
      renderLoggedOut();
    }
  }

  return { init, renderLoggedOut, renderLoggedIn };
})();

document.addEventListener("DOMContentLoaded", () => {
  UI.setYear();
  UI.attachNavHandlers();
  Auth.init();

  Catalog.initFilters();
  Details.init();
  Quiz.init();
  Cart.init();
  OrderTracking.init();

  Catalog.loadToys();
  Rewards.loadRewards();
  Articles.loadArticles();
  Notifications.load();

  const openToyId = sessionStorage.getItem("openToyId");
  if (openToyId) {
    sessionStorage.removeItem("openToyId");
    setTimeout(() => Router.openToyDetails(openToyId), 300);
  }
});

