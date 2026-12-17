"use strict";

document.addEventListener("DOMContentLoaded", () => {
  initHeaderScroll();
  initMobileMenu();
  initModals();
  initCurrentYear();
  initPlugins();
  initSmoothScroll();
});

/* === Утилиты === */

/**
 * Блокировка / разблокировка прокрутки страницы (для меню и модальных окон)
 * @param {boolean} isLocked
 */
function toggleScrollLock(isLocked) {
  document.body.classList.toggle("is-scroll-locked", isLocked);
}

/* === Шапка при скролле === */

function initHeaderScroll() {
  const header = document.querySelector(".js-header");
  if (!header) return;

  const SCROLL_THRESHOLD = 20;

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > SCROLL_THRESHOLD);
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* === Мобильное меню (бургер) === */

function initMobileMenu() {
  const burgerBtn = document.querySelector(".js-burger-btn");
  const menu = document.querySelector(".js-mobile-menu");
  if (!burgerBtn || !menu) return;

  const closeMenu = () => {
    burgerBtn.classList.remove("is-active");
    menu.classList.remove("is-open");
    burgerBtn.setAttribute("aria-expanded", "false");
    toggleScrollLock(false);
  };

  const toggleMenu = () => {
    const isOpen = !menu.classList.contains("is-open");
    burgerBtn.classList.toggle("is-active", isOpen);
    menu.classList.toggle("is-open", isOpen);
    burgerBtn.setAttribute("aria-expanded", String(isOpen));
    toggleScrollLock(isOpen);
  };

  burgerBtn.addEventListener("click", toggleMenu);

  // Закрытие меню при клике на любую ссылку внутри него
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      closeMenu();
    }
  });

  // Закрытие по клавише Escape
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu.classList.contains("is-open")) {
      closeMenu();
    }
  });
}

/* === Модальные окна (делегирование событий) === */

function initModals() {
  let activeModal = null;

  const openModal = (modalId) => {
    const modal = document.querySelector(`[data-modal="${modalId}"]`);
    if (!modal) return;

    if (activeModal) closeModal();

    activeModal = modal;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    toggleScrollLock(true);
  };

  const closeModal = () => {
    if (!activeModal) return;

    activeModal.classList.remove("is-open");
    activeModal.setAttribute("aria-hidden", "true");
    activeModal = null;
    toggleScrollLock(false);
  };

  document.addEventListener("click", (event) => {
    const openTrigger = event.target.closest("[data-modal-open]");
    if (openTrigger) {
      event.preventDefault();
      openModal(openTrigger.dataset.modalOpen);
      return;
    }

    const closeTrigger = event.target.closest("[data-modal-close]");
    if (closeTrigger || (activeModal && event.target === activeModal)) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activeModal) {
      closeModal();
    }
  });
}

/* === Актуальный год в подвале === */

function initCurrentYear() {
  const yearElements = document.querySelectorAll("[data-current-year]");
  if (!yearElements.length) return;

  const currentYear = String(new Date().getFullYear());
  yearElements.forEach((el) => {
    el.textContent = currentYear;
  });
}

/* === Плавный скролл по якорям (на текущей и между страницами) === */

function initSmoothScroll() {
  const STORAGE_KEY = "smoothScrollTarget";

  // Нормализация пути, чтобы "/" и "/index.html" считались одной страницей
  const normalizePath = (pathname) =>
    pathname.replace(/\/index\.html$/i, "/").replace(/\/+$/, "") || "/";

  // Учёт высоты фиксированной/липкой шапки (если она есть)
  const getHeaderOffset = () => {
    const header = document.querySelector(".js-header, .header");
    if (!header) return 0;
    const position = window.getComputedStyle(header).position;
    return position === "fixed" || position === "sticky"
      ? header.offsetHeight
      : 0;
  };

  // Плавная прокрутка к элементу с учётом prefers-reduced-motion
  const scrollToTarget = (hash) => {
    const targetId = decodeURIComponent(hash.slice(1));
    if (!targetId) return false;

    const target = document.getElementById(targetId);
    if (!target) return false;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const top =
      target.getBoundingClientRect().top + window.scrollY - getHeaderOffset();

    window.scrollTo({
      top: Math.max(0, top),
      behavior: reducedMotion ? "auto" : "smooth",
    });

    return true;
  };

  // 1. Обработка кликов по ссылкам (делегирование)
  document.addEventListener("click", (event) => {
    // Не мешаем модалкам, кликам средней кнопкой и открытию в новой вкладке (Ctrl/Cmd + клик)
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const link = event.target.closest("a[href]");
    if (!link) return;

    // Не трогаем внешние вкладки, скачивание и ссылки с явным исключением
    if (
      link.target === "_blank" ||
      link.hasAttribute("download") ||
      link.hasAttribute("data-no-smooth")
    ) {
      return;
    }

    const rawHref = link.getAttribute("href").trim();
    // Пропускаем пустые "#", mailto:, tel:, javascript:
    if (
      !rawHref ||
      rawHref === "#" ||
      /^(mailto:|tel:|javascript:)/i.test(rawHref)
    ) {
      return;
    }

    let url;
    try {
      url = new URL(link.href, window.location.href);
    } catch {
      return;
    }

    // Работаем только со ссылками внутри своего домена, у которых есть #якорь
    if (
      url.origin !== window.location.origin ||
      !url.hash ||
      url.hash === "#"
    ) {
      return;
    }

    const isSamePage =
      normalizePath(url.pathname) === normalizePath(window.location.pathname) &&
      url.search === window.location.search;

    if (isSamePage) {
      // Скролл на текущей странице
      if (scrollToTarget(url.hash)) {
        event.preventDefault();
        history.pushState(null, "", url.hash);
      }
    } else {
      // Переход на другую страницу: убираем #hash, чтобы браузер не прыгнул резко
      event.preventDefault();
      sessionStorage.setItem(STORAGE_KEY, url.hash);
      window.location.href = url.pathname + url.search;
    }
  });

  // 2. Плавный доскролл после перехода с другой страницы
  const pendingHash = sessionStorage.getItem(STORAGE_KEY);
  if (pendingHash) {
    sessionStorage.removeItem(STORAGE_KEY);

    // Ждём полной загрузки картинок и шрифтов, чтобы координаты блока не съехали
    window.addEventListener("load", () => {
      if (scrollToTarget(pendingHash)) {
        history.replaceState(null, "", pendingHash);
      }
    });
  }
}

/* === Сторонние библиотеки и jQuery-плагины === */

function initPlugins() {
  // Здесь инициализируются слайдеры (Swiper), галереи (Fancybox) и т.д.
  // Для jQuery-плагинов используйте проверку:
  // if (typeof jQuery !== 'undefined') { ... }
}
