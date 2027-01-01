/* Novalo Design — Interacciones UI (menú móvil, comparador, configurador WhatsApp, FAQ, reveal) */
(function () {
  const WHATSAPP_NUM = "34644629853";

  // ===== HEADER SCROLL =====
  const header = document.getElementById("site-header");
  if (header) {
    const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 24);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // ===== MOBILE DRAWER =====
  const menuToggle = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const drawerClose = document.getElementById("drawer-close");
  const drawerBackdrop = document.getElementById("drawer-backdrop");

  function setDrawer(open) {
    if (!mobileDrawer || !menuToggle) return;
    mobileDrawer.classList.toggle("open", open);
    mobileDrawer.setAttribute("aria-hidden", open ? "false" : "true");
    menuToggle.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (menuToggle) menuToggle.addEventListener("click", () => setDrawer(true));
  if (drawerClose) drawerClose.addEventListener("click", () => setDrawer(false));
  if (drawerBackdrop) drawerBackdrop.addEventListener("click", () => setDrawer(false));
  document.querySelectorAll(".mobile-nav a, .mobile-drawer-cta a").forEach((a) => {
    a.addEventListener("click", () => setDrawer(false));
  });

  // ===== SHOWCASE COMPARATOR =====
  const SHOWCASE_DATA = {
    "web": {
      "name": "Página web",
      "price": "300 €",
      "url": "ejemplo-interiores.es / pagina-web",
      "img": "img/ejemplo-avanzada.png",
      "alt": "Ejemplo anonimizado de Página web en ordenador",
      "media": "Recorrido completo en ordenador · Ejemplo anonimizado",
      "caption": "Ejemplo anonimizado de un estudio de interiorismo.",
      "summary": "Web a medida de nivel agencia: diseño premium con animaciones y 3D, perfecta en móvil y preparada para que tus clientes te encuentren y te escriban.",
      "points": [
        "Diseño premium con animaciones y 3D, perfecto en móvil",
        "Botón de WhatsApp y mapa de Google Maps",
        "Sección de reseñas reales de tus clientes",
        "SEO básico para ayudarte a aparecer en Google"
      ]
    },
    "tienda": {
      "name": "Web con tienda online",
      "price": "400 €",
      "url": "ejemplo-interiores.es / tienda",
      "img": "img/ejemplo-tienda.png",
      "alt": "Ejemplo ilustrativo de tienda online",
      "media": "Ejemplo interactivo · Prueba la cesta",
      "caption": "Ejemplo ilustrativo de una tienda online. Los precios de los productos son ficticios y no se realiza ninguna compra.",
      "summary": "Todo lo incluido en Página web, más una tienda online donde tus clientes eligen productos, los añaden a la cesta y compran desde la propia web.",
      "points": [
        "Todo lo incluido en Página web",
        "Catálogo de productos con fotos y precios",
        "Cesta de la compra",
        "Compra directa desde tu web"
      ]
    }
  };

  const showcaseTabs = Array.from(document.querySelectorAll(".showcase-tab"));
  const showcaseVideos = Array.from(document.querySelectorAll(".showcase-video"));
  const showcaseScreen = document.getElementById("showcase-screen");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let showcaseVisible = true;
  const showcaseUrl = document.getElementById("showcase-url");
  const showcaseName = document.getElementById("showcase-plan-name");
  const showcasePrice = document.getElementById("showcase-plan-price");
  const showcaseSummary = document.getElementById("showcase-summary");
  const showcasePoints = document.getElementById("showcase-points");
  const showcaseCta = document.getElementById("showcase-select-btn");

  const checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

  let activeShowcase = "web";

  function renderShowcase(key) {
    const data = SHOWCASE_DATA[key];
    if (!data) return;
    activeShowcase = key;
    showcaseTabs.forEach((tab) => {
      const isAct = tab.dataset.plan === key;
      tab.classList.toggle("active", isAct);
      tab.setAttribute("aria-selected", isAct ? "true" : "false");
    });
    switchShowcaseVideo(key);
    const shopPreview = document.getElementById("shop-preview");
    if (shopPreview) shopPreview.hidden = key !== "tienda";
    if (showcaseScreen) showcaseScreen.classList.toggle("is-shop", key === "tienda");
    const mediaLabel = document.getElementById("showcase-media-label");
    const caption = document.getElementById("showcase-caption");
    if (mediaLabel) mediaLabel.textContent = data.media;
    if (caption) caption.textContent = data.caption;
    if (showcaseUrl) showcaseUrl.textContent = data.url;
    if (showcaseName) showcaseName.textContent = data.name;
    if (showcasePrice) showcasePrice.textContent = data.price;
    if (showcaseSummary) showcaseSummary.textContent = data.summary;
    if (showcasePoints) {
      showcasePoints.innerHTML = data.points
        .map((p) => "<li>" + checkSvg + "<span>" + p + "</span></li>")
        .join("");
    }
    if (showcaseCta) {
      showcaseCta.dataset.selectPlan = key;
    }
  }

  function safePlay(video) {
    if (!video || reduceMotion || !showcaseVisible || document.hidden) return;
    const pr = video.play();
    if (pr && typeof pr.catch === "function") pr.catch(() => {});
  }

  function switchShowcaseVideo(key) {
    showcaseVideos.forEach((video) => {
      const isAct = video.dataset.plan === key;
      video.classList.toggle("is-active", isAct);
      video.setAttribute("aria-hidden", isAct ? "false" : "true");
      if (isAct) {
        video.removeAttribute("tabindex");
      } else {
        video.setAttribute("tabindex", "-1");
        video.pause();
      }
      if (isAct) safePlay(video);
    });
  }

  // Pausa los vídeos de ejemplo cuando la sección no está a la vista y reanuda el activo al volver.
  if (showcaseScreen && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        showcaseVisible = entry.isIntersecting;
        const active = showcaseVideos.find((v) => v.dataset.plan === activeShowcase);
        if (!active) return;
        if (showcaseVisible) safePlay(active);
        else showcaseVideos.forEach((v) => v.pause());
      });
    }, { threshold: 0.2 });
    io.observe(showcaseScreen);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) showcaseVideos.forEach((v) => v.pause());
    else safePlay(showcaseVideos.find((v) => v.dataset.plan === activeShowcase));
  });

  showcaseTabs.forEach((tab) => {
    tab.addEventListener("click", () => renderShowcase(tab.dataset.plan));
  });

  // ===== EJEMPLO INTERACTIVO DE TIENDA =====
  const shopPreview = document.getElementById("shop-preview");
  if (shopPreview) {
    const addButtons = Array.from(shopPreview.querySelectorAll(".shop-add"));
    const cartItems = document.getElementById("shop-cart-items");
    const cartCount = document.getElementById("shop-cart-count");
    const cartTotal = document.getElementById("shop-total");
    const cartEmpty = document.getElementById("shop-empty");
    const checkout = document.getElementById("shop-checkout");
    const clear = document.getElementById("shop-clear");
    const status = document.getElementById("shop-status");
    let cart = {};

    function renderCart() {
      cartItems.textContent = "";
      let count = 0;
      let total = 0;
      Object.keys(cart).forEach((name) => {
        const item = cart[name];
        count += item.qty;
        total += item.qty * item.price;
        const li = document.createElement("li");
        const label = document.createElement("span");
        label.textContent = item.qty + " × " + name;
        const price = document.createElement("span");
        price.textContent = item.qty * item.price + " €";
        li.append(label, price);
        cartItems.appendChild(li);
      });
      cartCount.textContent = "Cesta (" + count + ")";
      cartTotal.textContent = total + " €";
      cartEmpty.hidden = count !== 0;
      checkout.disabled = count === 0;
      clear.disabled = count === 0;
    }

    function addItem(btn) {
      const name = btn.dataset.name;
      if (!cart[name]) cart[name] = { price: Number(btn.dataset.price), qty: 0 };
      cart[name].qty += 1;
    }

    addButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        addItem(btn);
        status.textContent = "Producto añadido. Ejemplo sin compras reales.";
        renderCart();
      });
    });
    clear.addEventListener("click", () => {
      cart = {};
      status.textContent = "Ejemplo sin compras reales.";
      renderCart();
    });
    checkout.addEventListener("click", () => {
      status.textContent = "Así finalizaría la compra tu cliente. Este ejemplo no realiza cobros.";
    });
    if (addButtons[0]) addItem(addButtons[0]);
    renderCart();
  }

  // ===== WHATSAPP CONFIGURATOR =====
  const PLANS = {
    web: { label: "Página web", price: 300 },
    tienda: { label: "Web con tienda online", price: 400 }
  };

  let selectedPlan = "web";

  const planButtons = Array.from(document.querySelectorAll(".config-plan-btn"));
  const chkDomain = document.getElementById("chk-domain");
  const chkMaint = document.getElementById("chk-maint");
  const rowDomain = document.getElementById("row-domain");
  const rowMaint = document.getElementById("row-maint");
  const domainSub = document.getElementById("domain-sub");
  const businessInput = document.getElementById("business-input");

  const sumPlanLabel = document.getElementById("sum-plan-label");
  const sumPlanPrice = document.getElementById("sum-plan-price");
  const sumExtraLine = document.getElementById("sum-extra-line");
  const sumExtraLabel = document.getElementById("sum-extra-label");
  const sumExtraPrice = document.getElementById("sum-extra-price");
  const sumTotal = document.getElementById("sum-total");
  const sumPreview = document.getElementById("sum-preview");
  const waConfigBtn = document.getElementById("wa-config-btn");

  function updateConfigurator() {
    const plan = PLANS[selectedPlan] || PLANS.web;
    const hasMaint = chkMaint && chkMaint.checked;
    const hasDomain = chkDomain && chkDomain.checked && !hasMaint;

    if (chkDomain && rowDomain) {
      chkDomain.disabled = !!hasMaint;
      if (hasMaint) chkDomain.checked = false;
      rowDomain.classList.toggle("disabled", !!hasMaint);
      rowDomain.classList.toggle("checked", hasDomain);
      if (domainSub) {
        domainSub.textContent = hasMaint
          ? "Ya incluido dentro del mantenimiento mensual"
          : "Tu dirección tipo www.tunegocio.es registrada a tu nombre";
      }
    }
    if (rowMaint) rowMaint.classList.toggle("checked", !!hasMaint);

    planButtons.forEach((btn) => {
      const act = btn.dataset.plan === selectedPlan;
      btn.classList.toggle("active", act);
      btn.setAttribute("aria-pressed", act ? "true" : "false");
    });

    if (sumPlanLabel) sumPlanLabel.textContent = plan.label + " (pago único)";
    if (sumPlanPrice) sumPlanPrice.textContent = plan.price + " €";

    if (sumExtraLine && sumExtraLabel && sumExtraPrice) {
      if (hasMaint) {
        sumExtraLine.style.display = "flex";
        sumExtraLabel.textContent = "Mantenimiento (incluye dominio .es)";
        sumExtraPrice.textContent = "15 €/mes";
      } else if (hasDomain) {
        sumExtraLine.style.display = "flex";
        sumExtraLabel.textContent = "Dominio .es propio";
        sumExtraPrice.textContent = "20 €/año";
      } else {
        sumExtraLine.style.display = "none";
      }
    }

    if (sumTotal) {
      sumTotal.textContent = plan.price + " €";
    }

    const biz = businessInput ? businessInput.value.trim() : "";
    let msg = "Hola Novalo Design, me interesa el plan " + plan.label + " (" + plan.price + " € pago único)";
    if (biz) {
      msg += " para mi negocio: " + biz + ".";
    } else {
      msg += " para mi negocio.";
    }
    if (hasMaint) {
      msg += " También me interesa el mantenimiento opcional de 15 €/mes (con dominio .es incluido).";
    } else if (hasDomain) {
      msg += " También me gustaría añadir dominio .es propio (20 €/año).";
    }
    msg += " ¿Podemos ver una propuesta visual sin compromiso?";

    if (sumPreview) sumPreview.textContent = "«" + msg + "»";
    if (waConfigBtn) {
      waConfigBtn.href = "https://wa.me/" + WHATSAPP_NUM + "?text=" + encodeURIComponent(msg);
    }
  }

  planButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedPlan = btn.dataset.plan;
      updateConfigurator();
    });
  });

  if (chkDomain) chkDomain.addEventListener("change", updateConfigurator);
  if (chkMaint) chkMaint.addEventListener("change", updateConfigurator);
  if (businessInput) businessInput.addEventListener("input", updateConfigurator);

  // Plan cards & showcase button select plan in configurator and scroll
  document.querySelectorAll("[data-select-plan]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const p = el.dataset.selectPlan;
      if (p && PLANS[p]) {
        selectedPlan = p;
        updateConfigurator();
      }
      const target = document.getElementById("configurador");
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  updateConfigurator();

  // ===== FAQ ACCORDION =====
  const faqItems = Array.from(document.querySelectorAll(".faq-item"));
  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    const panel = item.querySelector(".faq-panel");
    if (!trigger || !panel) return;

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("open");
      faqItems.forEach((other) => {
        other.classList.remove("open");
        const ot = other.querySelector(".faq-trigger");
        const op = other.querySelector(".faq-panel");
        if (ot) ot.setAttribute("aria-expanded", "false");
        if (op) op.style.maxHeight = "0px";
      });
      if (!isOpen) {
        item.classList.add("open");
        trigger.setAttribute("aria-expanded", "true");
        panel.style.maxHeight = panel.scrollHeight + "px";
      }
    });
  });

  // ===== REVEAL ON SCROLL =====
  const revealEls = Array.from(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }
})();
