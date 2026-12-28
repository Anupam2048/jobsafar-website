/* ==========================================================================
   JobSafar — Progressive Enhancement Script
   Zero tracking, zero external requests, safe DOM updates only (no innerHTML).
   ========================================================================== */
(function () {
  "use strict";

  const DESKTOP_BREAKPOINT = 900;

  /* ------------------------------------------------------------------------
     1. Sticky Header Scroll State
     ------------------------------------------------------------------------ */
  const header = document.querySelector(".site-header");
  if (header) {
    const updateHeaderShadow = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 10);
    };
    updateHeaderShadow();
    window.addEventListener("scroll", updateHeaderShadow, { passive: true });
  }

  /* ------------------------------------------------------------------------
     2. Accessible Mobile Navigation Menu
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById("menu-toggle");
  const primaryNav = document.getElementById("primary-nav");

  if (menuToggle && primaryNav) {
    const setMenuOpen = (isOpen) => {
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      primaryNav.classList.toggle("is-open", isOpen);
    };

    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!expanded);
    });

    // Close menu when a nav link is selected on mobile
    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        if (window.innerWidth < DESKTOP_BREAKPOINT) {
          setMenuOpen(false);
        }
      });
    });

    // Close menu on Escape key
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    // Close menu on click outside header
    document.addEventListener("click", (event) => {
      if (
        window.innerWidth < DESKTOP_BREAKPOINT &&
        menuToggle.getAttribute("aria-expanded") === "true" &&
        header &&
        !header.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });

    // Reset state cleanly when resizing up to desktop
    window.addEventListener("resize", () => {
      if (window.innerWidth >= DESKTOP_BREAKPOINT) {
        setMenuOpen(false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Active Section Highlighting in Header Nav
     ------------------------------------------------------------------------ */
  const sections = Array.from(document.querySelectorAll("main section[id]"));
  const navLinks = Array.from(document.querySelectorAll(".nav-link"));

  if (sections.length > 0 && navLinks.length > 0 && "IntersectionObserver" in window) {
    const linkById = new Map();
    navLinks.forEach((link) => {
      const href = link.getAttribute("href") || "";
      if (href.startsWith("#")) {
        linkById.set(href.slice(1), link);
      }
    });

    if (linkById.size > 0) {
      const setActive = (id) => {
        linkById.forEach((link, key) => {
          link.classList.toggle("is-active", key === id);
        });
      };

      const sectionObserver = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible.length > 0) {
            setActive(visible[0].target.id);
          }
        },
        {
          rootMargin: "-25% 0px -55% 0px",
          threshold: [0.1, 0.25, 0.5]
        }
      );

      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  /* ------------------------------------------------------------------------
     4. Verified Jobs Filter & Live Search (DOM-driven, progressive enhancement)
     ------------------------------------------------------------------------ */
  const jobsToolbar = document.getElementById("jobs-toolbar");
  const jobsGrid = document.getElementById("jobs-grid");
  const jobsEmpty = document.getElementById("jobs-empty");
  const jobsStatus = document.getElementById("jobs-status");
  const searchInput = document.getElementById("job-search");
  const resetBtn = document.getElementById("reset-filters");

  if (jobsToolbar && jobsGrid) {
    const jobCards = Array.from(jobsGrid.querySelectorAll(".job-card"));
    const filterButtons = Array.from(jobsToolbar.querySelectorAll(".filter-chip"));
    let activeFilter = "all";

    // Calculate accurate badge counts directly from current DOM cards
    const updateCounts = () => {
      const counts = { all: jobCards.length, freshers: 0, remote: 0, salary: 0 };
      jobCards.forEach((card) => {
        const tags = (card.dataset.tags || "").split(/\s+/).filter(Boolean);
        if (tags.includes("freshers")) counts.freshers += 1;
        if (tags.includes("remote")) counts.remote += 1;
        if (tags.includes("salary")) counts.salary += 1;
      });

      Object.entries(counts).forEach(([key, value]) => {
        const countEl = jobsToolbar.querySelector(`[data-count="${key}"]`);
        if (countEl) countEl.textContent = String(value);
      });
    };

    const applyFilters = () => {
      const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      let visibleCount = 0;

      jobCards.forEach((card) => {
        const tags = (card.dataset.tags || "").split(/\s+/).filter(Boolean);
        const searchText = [
          card.dataset.search || "",
          card.textContent || ""
        ].join(" ").toLowerCase();

        const matchesFilter = activeFilter === "all" || tags.includes(activeFilter);
        const matchesQuery = query === "" || searchText.includes(query);
        const show = matchesFilter && matchesQuery;

        card.hidden = !show;
        if (show) visibleCount += 1;
      });

      if (jobsEmpty) {
        jobsEmpty.hidden = visibleCount > 0;
      }

      if (jobsStatus) {
        jobsStatus.textContent = `Showing ${visibleCount} of ${jobCards.length} verified openings.`;
      }
    };

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeFilter = btn.dataset.filter || "all";
        filterButtons.forEach((other) => {
          const isCurrent = other === btn;
          other.classList.toggle("is-active", isCurrent);
          other.setAttribute("aria-pressed", String(isCurrent));
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilters);
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        activeFilter = "all";
        if (searchInput) searchInput.value = "";
        filterButtons.forEach((btn) => {
          const isAll = btn.dataset.filter === "all";
          btn.classList.toggle("is-active", isAll);
          btn.setAttribute("aria-pressed", String(isAll));
        });
        applyFilters();
      });
    }

    updateCounts();
    jobsToolbar.hidden = false;
    applyFilters();
  }

  /* ------------------------------------------------------------------------
     5. Copy Employer Email Helper
     ------------------------------------------------------------------------ */
  const copyButtons = Array.from(document.querySelectorAll(".copy-btn[data-copy]"));

  const fallbackCopy = (text) => {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.setAttribute("readonly", "");
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    document.body.appendChild(temp);
    temp.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(temp);
    return ok;
  };

  copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const value = button.dataset.copy;
      if (!value) return;

      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(value);
          copied = true;
        } catch {
          copied = fallbackCopy(value);
        }
      } else {
        copied = fallbackCopy(value);
      }

      if (!copied) {
        button.textContent = "Failed";
        window.setTimeout(() => {
          button.textContent = "Copy";
        }, 1800);
        return;
      }

      button.textContent = "Copied";
      button.classList.add("is-copied");
      if (jobsStatus) {
        jobsStatus.textContent = `Copied email address ${value} to clipboard.`;
      }

      window.setTimeout(() => {
        button.textContent = "Copy";
        button.classList.remove("is-copied");
      }, 2000);
    });
  });

  /* ------------------------------------------------------------------------
     6. Subtle Scroll Reveal (respects prefers-reduced-motion)
     ------------------------------------------------------------------------ */
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    const revealTargets = Array.from(
      document.querySelectorAll(".snapshot-card, .job-card, .data-card, .verify-card, .ken-disclosure, .contact-card")
    );

    revealTargets.forEach((el) => el.classList.add("reveal"));

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }
})();
