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

// DAVAO LIGHTBOX: the photo flies out of its thumbnail, and flies back when closed
const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
const lightboxClose = document.getElementById("lightboxClose");
let lastFocused = null;      // used by the fan gallery
let viewerTrigger = null;    // card that opened the viewer
let lightboxOrigin = null;   // thumbnail image the photo flies from
let lightboxBusy = false;

const LB_EASE = "cubic-bezier(.2, .8, .2, 1)";
const LB_BG = "rgba(10, 10, 13, 0.6)";   // keep equal to .lightbox background in CSS
const LB_BLUR = "blur(18px)";

// transform that makes the full-size photo sit exactly on a thumbnail
function lightboxFlip(rect) {
    const to = lightboxImg.getBoundingClientRect();
    const dx = rect.left + rect.width / 2 - (to.left + to.width / 2);
    const dy = rect.top + rect.height / 2 - (to.top + to.height / 2);
    return `translate(${dx}px, ${dy}px) scale(${rect.width / to.width})`;
}

function thumbRect() {
    if (!lightboxOrigin || !lightboxOrigin.isConnected) return null;
    const r = lightboxOrigin.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight ? r : null;
}

async function openViewer(photo, trigger) {
    if (lightboxBusy) return;
    lightboxBusy = true;

    viewerTrigger = trigger;
    lightboxOrigin = trigger ? trigger.querySelector("img") : null;

    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.title;
    lightboxCaption.textContent = "";
    const title = document.createElement("strong");
    title.textContent = photo.title;
    const desc = document.createElement("span");
    desc.textContent = photo.desc;
    lightboxCaption.append(title, desc);

    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    try { await lightboxImg.decode(); } catch (e) {}

    if (!reduceMotion) {
        const rect = thumbRect();
        lightbox.animate(
            [{ backgroundColor: "rgba(10,10,13,0)", backdropFilter: "blur(0px)" },
             { backgroundColor: LB_BG, backdropFilter: LB_BLUR }],
            { duration: 450, easing: "ease-out" }
        );
        lightboxImg.animate(
            rect
                ? [{ transform: lightboxFlip(rect) }, { transform: "none" }]
                : [{ opacity: 0, transform: "scale(.88)" }, { opacity: 1, transform: "none" }],
            { duration: 700, easing: LB_EASE }
        );
        lightboxCaption.animate(
            [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
            { duration: 500, delay: 350, easing: LB_EASE, fill: "backwards" }
        );
        lightboxClose.animate(
            [{ opacity: 0, transform: "rotate(-90deg) scale(.5)" }, { opacity: 1, transform: "none" }],
            { duration: 500, delay: 300, easing: LB_EASE, fill: "backwards" }
        );
    }

    if (lightboxOrigin) lightboxOrigin.style.visibility = "hidden";
    lightboxClose.focus();
    lightboxBusy = false;
}

async function closeLightbox() {
    if (lightbox.hidden || lightboxBusy) return;
    lightboxBusy = true;

    if (!reduceMotion) {
        const rect = thumbRect();
        document.querySelectorAll(".lb-nav, .lb-count").forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }));
        const out = { duration: 450, easing: "cubic-bezier(.6, 0, .2, 1)", fill: "forwards" };
        const runs = [
            lightboxCaption.animate(
                [{ opacity: 1 }, { opacity: 0, transform: "translateY(10px)" }],
                { duration: 200, fill: "forwards" }
            ),
            lightboxClose.animate(
                [{ opacity: 1 }, { opacity: 0, transform: "rotate(90deg) scale(.5)" }],
                { duration: 250, fill: "forwards" }
            ),
            lightboxImg.animate(
                rect
                    ? [{ transform: "none" }, { transform: lightboxFlip(rect) }]
                    : [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.9)" }],
                out
            ),
            lightbox.animate(
                [{ backgroundColor: LB_BG, backdropFilter: LB_BLUR },
                 { backgroundColor: "rgba(10,10,13,0)", backdropFilter: "blur(0px)" }],
                { ...out, delay: 120, duration: 400 }
            )
        ];
        await Promise.all(runs.map((a) => a.finished.catch(() => {})));
        lightbox.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    }

    lightbox.hidden = true;
    if (lightboxOrigin) lightboxOrigin.style.visibility = "";
    if (gallery.hidden) document.body.style.overflow = "";
    if (viewerTrigger) viewerTrigger.focus({ preventScroll: true });
    lightboxBusy = false;
}

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (e) => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lightbox.hidden) closeLightbox(); });

// CONTACT FORM (sends straight to your email through Web3Forms)
const WEB3FORMS_KEY = "e074d85a-7754-42f9-aa3f-95cf952acb47"; // EDIT THIS
const form = document.getElementById("contactForm");
const status = document.getElementById("formStatus");

form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let valid = true;
    form.querySelectorAll("input:not([type=checkbox]), textarea").forEach((field) => {
        const ok = field.value.trim() && field.checkValidity();
        field.classList.toggle("invalid", !ok);
        if (!ok) valid = false;
    });

    if (!valid) {
        status.className = "form-status error";
        status.textContent = "Please fill in every field with a valid email.";
        return;
    }

    const btn = form.querySelector("button[type=submit]");
    const data = new FormData(form);
    const payload = {
        access_key: WEB3FORMS_KEY,
        subject: `Portfolio message from ${data.get("name")}`,
        from_name: "Portfolio Contact Form",
        name: data.get("name").trim(),
        email: data.get("email").trim(),
        message: data.get("message").trim(),
        botcheck: data.get("botcheck") ? true : false
    };

    btn.disabled = true;
    btn.textContent = "Sending...";
    status.className = "form-status";
    status.textContent = "";

    try {
        const res = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload)
        });
        const json = await res.json();

        if (json.success) {
            status.textContent = "Message sent! Thank you, I'll get back to you soon.";
            form.reset();
        } else {
            throw new Error(json.message || "Request failed");
        }
    } catch (err) {
        status.className = "form-status error";
        status.textContent = "Sorry, the message could not be sent. Please try again later.";
    } finally {
        btn.disabled = false;
        btn.textContent = "Send message ↗";
    }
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
const davaoPhotos = [
    { src: "images/davao/davao1.jpg", title: "HCDC Student Lounge", desc: "Tour Pre-departure and attendance" },
    { src: "images/davao/davao2.jpg", title: "CDRRMO", desc: "Central 911 Compound, Daang Patnubay, Sandawa, Matina, Davao City." },
    { src: "images/davao/davao3.jpg", title: "Jairosoft Inc.", desc: "Buhangin, Davao City, Davao del Sur" },
    { src: "images/davao/davao4.jpg", title: "Jairosoft Inc.", desc: "Workplace/Computer Lab" },
    { src: "images/davao/davao5.jpg", title: "VITRO Davao", desc: "C. Bangoy St., Davao City" },
    { src: "images/davao/davao6.jpg", title: "PLDT Ponciano Exchange Bldg.", desc: "C. Bangoy St., Davao City" },
    { src: "images/davao/davao7.jpg", title: "PLDT InnoLab", desc: "C. Bangoy St., Davao City" },
    { src: "images/davao/davao8.jpg", title: "VITRO Davao Meeting Room", desc: "C. Bangoy St., Davao City" }
];

const fan = document.getElementById("fan");
const gallery = document.getElementById("gallery");
const galleryGrid = document.getElementById("galleryGrid");
const galleryClose = document.getElementById("galleryClose");

function closeGallery() {
    if (gallery.hidden || gallery.classList.contains("leaving")) return;
    gallery.classList.add("leaving");
    setTimeout(() => {
        gallery.hidden = true;
        gallery.classList.remove("leaving");
        document.body.style.overflow = "";
        if (lastFocused) lastFocused.focus({ preventScroll: true });
    }, reduceMotion ? 0 : 350);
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

// SOFT FLOATING PARTICLES (canvas)
const pCanvas = document.getElementById("particles");

if (pCanvas) {
    const ctx = pCanvas.getContext("2d");
    const colors = ["167,139,250", "53,184,120", "163,201,58", "245,242,250"];

    // Isang malambot na butil bawat kulay, ginagamit ulit para magaan
    const sprites = colors.map((c) => {
        const s = document.createElement("canvas");
        s.width = s.height = 64;
        const g = s.getContext("2d");
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, `rgba(${c},1)`);
        grad.addColorStop(0.35, `rgba(${c},0.45)`);
        grad.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
        return s;
    });

    let w = 0, h = 0, parts = [], mx = 0, my = 0, tx = 0, ty = 0;

    function makeParticles() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = window.innerWidth;
        h = window.innerHeight;
        pCanvas.width = w * dpr;
        pCanvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = Math.max(55, Math.min(140, Math.round((w * h) / 11000)));
        parts = Array.from({ length: count }, () => ({
            x: Math.random() * w,
            y: Math.random() * h,
            size: 14 + Math.random() * 30,          // laki ng butil kasama ang glow
            depth: 0.3 + Math.random() * 0.7,       // mas malapit = mas mabilis at mas maliwanag
            vy: -(0.06 + Math.random() * 0.22),
            vx: (Math.random() - 0.5) * 0.12,
            alpha: 0.35 + Math.random() * 0.5,
            phase: Math.random() * Math.PI * 2,
            twinkle: 0.4 + Math.random() * 1.2,
            sprite: sprites[Math.floor(Math.random() * sprites.length)]
        }));
    }

    function draw(t) {
        ctx.clearRect(0, 0, w, h);
        mx += (tx - mx) * 0.04;
        my += (ty - my) * 0.04;

        for (const p of parts) {
            if (!reduceMotion) {
                p.y += p.vy * p.depth * 2;
                p.x += p.vx;
                if (p.y < -p.size) { p.y = h + p.size; p.x = Math.random() * w; }
                if (p.x < -p.size) p.x = w + p.size;
                if (p.x > w + p.size) p.x = -p.size;
            }
            const pulse = reduceMotion ? 1 : 0.55 + 0.45 * Math.sin(t * 0.001 * p.twinkle + p.phase);
            ctx.globalAlpha = p.alpha * p.depth * pulse;
            const dx = p.x + mx * 40 * p.depth;
            const dy = p.y + my * 40 * p.depth;
            ctx.drawImage(p.sprite, dx - p.size / 2, dy - p.size / 2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
        if (!reduceMotion) requestAnimationFrame(draw);
    }

    window.addEventListener("mousemove", (e) => {
        tx = e.clientX / w - 0.5;
        ty = e.clientY / h - 0.5;
    }, { passive: true });

    let resizeTimer;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => { makeParticles(); if (reduceMotion) draw(0); }, 150);
    });

    makeParticles();
    requestAnimationFrame(draw);
}

// LIGHTBOX NAVIGATION (prev / next)
const lbPrev = document.getElementById("lbPrev");
const lbNext = document.getElementById("lbNext");
const lbCount = document.getElementById("lbCount");
let viewerIndex = 0;

function setCaption(photo) {
    lightboxCaption.textContent = "";
    const title = document.createElement("strong");
    title.textContent = photo.title;
    const desc = document.createElement("span");
    desc.textContent = photo.desc;
    lightboxCaption.append(title, desc);
}

function updateNav() {
    lbPrev.hidden = lbNext.hidden = davaoPhotos.length < 2;
    lbCount.textContent = `${viewerIndex + 1} / ${davaoPhotos.length}`;
}

// remember which photo is open
const baseOpenViewer = openViewer;
openViewer = async function (photo, trigger) {
    viewerIndex = Math.max(0, davaoPhotos.indexOf(photo));
    updateNav();
    await baseOpenViewer(photo, trigger);
};

async function showPhoto(i, dir) {
    const n = davaoPhotos.length;
    if (n < 2 || lightbox.hidden || lightboxBusy) return;
    lightboxBusy = true;
    i = (i + n) % n;
    const photo = davaoPhotos[i];

    // current photo slides out
    let out = [];
    if (!reduceMotion) {
        const o = { duration: 220, easing: "ease-in", fill: "forwards" };
        out = [
            lightboxImg.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-dir * 70}px) scale(.96)` }], o),
            lightboxCaption.animate([{ opacity: 1 }, { opacity: 0 }], o)
        ];
        await Promise.all(out.map((a) => a.finished.catch(() => {})));
    }

    // point the "fly back" target at the new photo's thumbnail
    const card = galleryGrid.children[i];
    if (lightboxOrigin) lightboxOrigin.style.visibility = "";
    card.scrollIntoView({ block: "center" });
    lightboxOrigin = card.querySelector("img");
    viewerTrigger = card;
    if (lightboxOrigin) lightboxOrigin.style.visibility = "hidden";

    viewerIndex = i;
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.title;
    setCaption(photo);
    updateNav();
    try { await lightboxImg.decode(); } catch (e) {}

    // new photo slides in
    out.forEach((a) => a.cancel());
    if (!reduceMotion) {
        lightboxImg.animate(
            [{ opacity: 0, transform: `translateX(${dir * 70}px) scale(.96)` }, { opacity: 1, transform: "none" }],
            { duration: 450, easing: LB_EASE }
        );
        lightboxCaption.animate(
            [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }],
            { duration: 400, delay: 120, easing: LB_EASE, fill: "backwards" }
        );
    }

    [i - 1, i + 1].forEach((k) => { new Image().src = davaoPhotos[(k + n) % n].src; });
    lightboxBusy = false;
}

lbPrev.addEventListener("click", () => showPhoto(viewerIndex - 1, -1));
lbNext.addEventListener("click", () => showPhoto(viewerIndex + 1, 1));

document.addEventListener("keydown", (e) => {
    if (lightbox.hidden) return;
    if (e.key === "ArrowLeft") showPhoto(viewerIndex - 1, -1);
    if (e.key === "ArrowRight") showPhoto(viewerIndex + 1, 1);
});

// swipe on phones
let swipeX = null;
lightbox.addEventListener("touchstart", (e) => { swipeX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener("touchend", (e) => {
    if (swipeX === null) return;
    const dx = e.changedTouches[0].clientX - swipeX;
    swipeX = null;
    if (Math.abs(dx) > 50) showPhoto(viewerIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
}, { passive: true });