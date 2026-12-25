/* Novalo Design — Interacciones UI (menú móvil, comparador, configurador WhatsApp, FAQ, reveal) */
(function () {
  const WHATSAPP_NUM = "34611751707";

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
    basica: {
      name: "Web Básica",
      price: "130 €",
      url: "ejemplo-interiores.es / nivel-basica",
      img: "img/ejemplo-basica.png",
      alt: "Ejemplo real anonimizado de Web Básica en ordenador",
      summary: "Limpia, directa y muy rápida de leer. Pensada para que cualquier cliente que te encuentre en Google entienda qué haces y te llame o escriba por WhatsApp al instante.",
      points: [
        "Diseño claro con botones visibles de Llamar y WhatsApp",
        "Servicios bien estructurados sin distracciones",
        "Horario comercial y mapa interactivo de ubicación",
        "Pago único sin cuotas obligatorias"
      ]
    },
    profesional: {
      name: "Web Profesional",
      price: "180 €",
      url: "ejemplo-interiores.es / nivel-profesional",
      img: "img/ejemplo-profesional.png",
      alt: "Ejemplo real anonimizado de Web Profesional en ordenador",
      summary: "Un salto visual inmediato con identidad editorial propia, ritmo cuidado y prueba social real para diferenciarte de la competencia local.",
      points: [
        "Diseño con personalidad propia y paleta a medida",
        "Animación de entrada suave y detalles visuales cuidados",
        "Galería destacada de trabajos o instalaciones",
        "Bloque de reseñas reales de clientes"
      ]
    },
    avanzada: {
      name: "Web Avanzada",
      price: "210 €",
      url: "ejemplo-interiores.es / nivel-avanzada",
      img: "img/ejemplo-avanzada.png",
      alt: "Ejemplo real anonimizado de Web Avanzada en ordenador",
      summary: "Acabado de agencia de alto nivel: composición a pantalla completa, navegación multi-sección y herramientas interactivas para captar citas mejor cualificadas.",
      points: [
        "Estilo premium completo con menú de varias secciones",
        "Reserva de cita interactiva directa hacia tu WhatsApp",
        "Sección de equipo para generar cercanía y confianza",
        "Bloque dedicado para reforzar el SEO local en Google"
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

  let activeShowcase = "profesional";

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
      try { video.currentTime = 0; } catch (e) {}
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

  // ===== WHATSAPP CONFIGURATOR =====
  const PLANS = {
    basica: { label: "Web Básica", price: 130 },
    profesional: { label: "Web Profesional", price: 180 },
    avanzada: { label: "Web Avanzada", price: 210 }
  };

  let selectedPlan = "profesional";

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
    const plan = PLANS[selectedPlan] || PLANS.profesional;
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
    let msg = "Hola Novalo Design, me interesa una " + plan.label + " (" + plan.price + " € pago único)";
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
