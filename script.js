document.documentElement.classList.add("js");

// MOBILE NAVIGATION
const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

function setMenu(open) {
    navLinks.classList.toggle("show", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "✕" : "☰";
}

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => setMenu(!navLinks.classList.contains("show")));
    navLinks.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
}

// ACTIVE NAVIGATION LINK (IntersectionObserver: no scroll listener needed)
const sections = document.querySelectorAll("main section[id]");
const navigationLinks = document.querySelectorAll(".nav-links a");

const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navigationLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
    });
}, { rootMargin: "-40% 0px -55% 0px" });

sections.forEach((s) => spy.observe(s));

// SCROLL REVEAL
const reveals = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            obs.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });
reveals.forEach((el) => revealObserver.observe(el));

// COUNT-UP STATS
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const countObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = Number(el.dataset.count);
        obs.unobserve(el);
        if (reduceMotion) { el.textContent = target; return; }
        let n = 0;
        const step = setInterval(() => {
            n += 1;
            el.textContent = n;
            if (n >= target) clearInterval(step);
        }, 180);
    });
}, { threshold: 0.6 });
document.querySelectorAll("[data-count]").forEach((el) => countObserver.observe(el));

// DAVAO LIGHTBOX
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");
let lastFocused = null;

function openLightbox(item) {
    const img = item.querySelector("img");
    if (!img) return; // photo not added yet
    lastFocused = item;
    lightboxImg.src = item.dataset.src || img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = item.dataset.caption || "";
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
}

function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
}

document.querySelectorAll(".tour-item").forEach((item) => item.addEventListener("click", () => openLightbox(item)));
lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lightbox.hidden) closeLightbox(); });

// CONTACT FORM (opens the visitor's email app; no backend needed)
const CONTACT_EMAIL = "youremail@example.com"; // EDIT THIS
const form = document.getElementById("contactForm");
const status = document.getElementById("formStatus");

form.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = data.get("name").trim();
    const email = data.get("email").trim();
    const message = data.get("message").trim();

    let valid = true;
    form.querySelectorAll("input, textarea").forEach((field) => {
        const ok = field.value.trim() && field.checkValidity();
        field.classList.toggle("invalid", !ok);
        if (!ok) valid = false;
    });

    status.classList.toggle("error", !valid);
    if (!valid) {
        status.textContent = "Please fill in every field with a valid email.";
        return;
    }

    const subject = encodeURIComponent(`Portfolio message from ${name}`);
    const body = encodeURIComponent(`${message}\n\nFrom: ${name} (${email})`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    status.textContent = "Opening your email app. Press send there to finish.";
    form.reset();
});

// FOOTER YEAR
document.getElementById("year").textContent = new Date().getFullYear();

// ANIMATED TEXT (split into words, replay every time it enters the screen)
function splitWords(el) {
    let i = 0;
    [...el.childNodes].forEach((node) => {
        if (node.nodeType === 3) {
            const frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach((part) => {
                if (!part) return;
                if (/^\s+$/.test(part)) { frag.append(" "); return; }
                const w = document.createElement("span");
                w.className = "word";
                w.textContent = part;
                w.style.setProperty("--i", i++);
                frag.append(w);
            });
            node.replaceWith(frag);
        } else if (node.nodeType === 1 && node.tagName !== "BR") {
            node.classList.add("word", "accent");
            node.style.setProperty("--i", i++);
        }
    });
}

document.querySelectorAll(".hero h1, .section-heading h2, .about-text h3").forEach((el) => {
    splitWords(el);
    el.classList.add("split");
});

const splitObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle("in", e.isIntersecting));
}, { threshold: 0.4 });
document.querySelectorAll(".split").forEach((el) => splitObserver.observe(el));

// NAVBAR: shrink on scroll
const navbar = document.querySelector(".navbar");
const onNavScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 30);
window.addEventListener("scroll", onNavScroll, { passive: true });
onNavScroll();

// NAVBAR: sliding pill that follows hover and the active link
const pill = document.createElement("span");
pill.className = "nav-pill";
navLinks.prepend(pill);

function movePill(link) {
    if (!link || getComputedStyle(pill).display === "none") return;
    const padX = 10, padY = 8;
    pill.style.left = `${link.offsetLeft - padX}px`;
    pill.style.top = `${link.offsetTop - padY}px`;
    pill.style.width = `${link.offsetWidth + padX * 2}px`;
    pill.style.height = `${link.offsetHeight + padY * 2}px`;
    pill.style.opacity = "1";
}

const activeLink = () => navLinks.querySelector("a.active");

navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("mouseenter", () => movePill(link));
});
navLinks.addEventListener("mouseleave", () => movePill(activeLink()));

new MutationObserver(() => movePill(activeLink()))
    .observe(navLinks, { subtree: true, attributes: true, attributeFilter: ["class"] });

window.addEventListener("resize", () => movePill(activeLink()));
window.addEventListener("load", () => movePill(activeLink()));

// IMAGE FRAME: 3D tilt that follows the mouse (desktop only)
const frame = document.querySelector(".image-frame");

if (frame && window.matchMedia("(hover: hover)").matches && !reduceMotion) {
    frame.addEventListener("mousemove", (e) => {
        const r = frame.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        frame.style.setProperty("--ry", `${x * 12}deg`);
        frame.style.setProperty("--rx", `${-y * 12}deg`);
    });

    frame.addEventListener("mouseleave", () => {
        frame.style.setProperty("--rx", "0deg");
        frame.style.setProperty("--ry", "0deg");
    });
}

// DAVAO FAN GALLERY
// EDIT: palitan ang title at desc ng bawat litrato
const davaoPhotos = [
    { src: "images/davao/davao1.jpg", title: "Photo 1", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao2.jpg", title: "Photo 2", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao3.jpg", title: "Photo 3", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao4.jpg", title: "Photo 4", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao5.jpg", title: "Photo 5", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao6.jpg", title: "Photo 6", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao7.jpg", title: "Photo 7", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." },
    { src: "images/davao/davao8.jpg", title: "Photo 8", desc: "Sumulat ng maikling kuwento tungkol sa lugar na ito." }
];

const fan = document.getElementById("fan");
const gallery = document.getElementById("gallery");
const galleryGrid = document.getElementById("galleryGrid");
const galleryClose = document.getElementById("galleryClose");

function openViewer(photo, trigger) {
    lastFocused = trigger;
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.title;
    lightboxCaption.textContent = `${photo.title} — ${photo.desc}`;
    lightbox.hidden = false;
    lightboxClose.focus();
}

function openGallery(index = 0, trigger = null) {
    lastFocused = trigger;
    gallery.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("galleryCount").textContent = `${davaoPhotos.length} photos`;
    const target = galleryGrid.children[index];
    if (target) target.scrollIntoView({ block: "center" });
    galleryClose.focus();
}

function closeGallery() {
    gallery.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused) lastFocused.focus();
}

if (fan) {
    fan.style.setProperty("--mid", (davaoPhotos.length - 1) / 2);

    davaoPhotos.forEach((photo, i) => {
        // Fan card
        const card = document.createElement("button");
        card.type = "button";
        card.className = "fan-card";
        card.style.setProperty("--i", i);
        card.setAttribute("aria-label", `Open gallery: ${photo.title}`);
        card.innerHTML = `
            <span class="fan-fallback">${photo.title}</span>
            <img src="${photo.src}" alt="${photo.title}" loading="lazy">
            <span class="fan-label">${photo.title}</span>`;
        card.querySelector("img").addEventListener("error", (e) => e.target.remove());
        card.addEventListener("click", () => openGallery(i, card));
        fan.append(card);

        // Gallery card
        const g = document.createElement("button");
        g.type = "button";
        g.className = "g-card";
        g.style.setProperty("--i", i);
        g.innerHTML = `
            <span class="g-img"><img src="${photo.src}" alt="${photo.title}" loading="lazy"></span>
            <span class="g-text"><h4>${photo.title}</h4><p>${photo.desc}</p></span>`;
        g.querySelector("img").addEventListener("error", (e) => e.target.remove());
        g.addEventListener("click", () => openViewer(photo, g));
        galleryGrid.append(g);
    });

    // Bumubuka ang pamaypay pag nakita sa screen, at inuulit tuwing babalik
    let readyTimer;
    new IntersectionObserver(([entry]) => {
        clearTimeout(readyTimer);
        fan.classList.remove("ready");
        fan.classList.toggle("open", entry.isIntersecting);
        if (entry.isIntersecting) {
            readyTimer = setTimeout(() => fan.classList.add("ready"), 1400);
        }
    }, { threshold: 0.5 }).observe(fan);

    document.getElementById("fanOpen").addEventListener("click", (e) => openGallery(0, e.currentTarget));
    galleryClose.addEventListener("click", closeGallery);

    // Capture phase: kung bukas ang viewer, ito muna ang isasara, hindi ang gallery
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && lightbox.hidden && !gallery.hidden) closeGallery();
    }, true);
}