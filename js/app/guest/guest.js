import { video } from "./video.js";
import { image } from "./image.js";
import { audio } from "./audio.js";
import { progress } from "./progress.js";
import { util } from "../../common/util.js";
import { bs } from "../../libs/bootstrap.js";
import { loader } from "../../libs/loader.js";
import { theme } from "../../common/theme.js";
import { lang } from "../../common/language.js";
import { storage } from "../../common/storage.js";
import { session } from "../../common/session.js";
import { offline } from "../../common/offline.js";
import { comment } from "../components/comment.js";
import * as confetti from "../../libs/confetti.js";
import { pool } from "../../connection/request.js";

export const guest = (() => {
  let information = null;
  let config = null;

  const countDownDate = () => {
    const count = new Date(
      document.body.getAttribute("data-time").replace(" ", "T"),
    ).getTime();
    const pad = (num) => (num < 10 ? `0${num}` : `${num}`);
    const day = document.getElementById("day");
    const hour = document.getElementById("hour");
    const minute = document.getElementById("minute");
    const second = document.getElementById("second");

    const updateCountdown = () => {
      const distance = Math.abs(count - Date.now());
      day.textContent = pad(Math.floor(distance / (1000 * 60 * 60 * 24)));
      hour.textContent = pad(
        Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
      );
      minute.textContent = pad(
        Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
      );
      second.textContent = pad(Math.floor((distance % (1000 * 60)) / 1000));
      util.timeOut(updateCountdown, 1000 - (Date.now() % 1000));
    };
    util.timeOut(updateCountdown);
  };

  const showGuestName = () => {
    const raw = window.location.search.split("to=");
    let name = null;
    if (raw.length > 1 && raw[1].length >= 1) {
      name = window.decodeURIComponent(raw[1]);
    }
    if (name) {
      const guestName = document.getElementById("guest-name");
      const div = document.createElement("div");
      div.classList.add("m-2");
      const template = `<small class="mt-0 mb-1 mx-0 p-0">${util.escapeHtml(guestName?.getAttribute("data-message"))}</small><p class="m-0 p-0" style="font-size: 1.25rem">${util.escapeHtml(name)}</p>`;
      util.safeInnerHTML(div, template);
      guestName?.appendChild(div);
    }
    const form = document.getElementById("form-name");
    if (form) {
      form.value = information.get("name") ?? name;
    }
  };

  // --- FUNGSI TAMPILKAN UCAPAN ---
  const renderComments = async () => {
    const container = document.getElementById("comments");
    const url = document.body.getAttribute("data-url");
    if (!container || !url) return;

    try {
      const response = await fetch(url);
      const data = await response.json();

      let html = "";
      data.forEach((item) => {
        html += `
                <div class="bg-theme-auto rounded-4 shadow-sm p-3 mb-3 animate__animated animate__fadeIn">
                    <div class="d-flex justify-content-between align-items-center">
                        <p class="fw-bold m-0" style="font-size: 0.95rem;">${util.escapeHtml(item.name)}</p>
                        <small class="text-secondary" style="font-size: 0.75rem;">Baru Saja</small>
                    </div>
                    <p class="text-primary mb-2" style="font-size: 0.8rem;">${item.presence === "1" || item.presence === "Datang" ? "✅ Datang" : "❌ Berhalangan"}</p>
                    <p class="m-0" style="font-size: 0.9rem;">${util.escapeHtml(item.comment)}</p>
                </div>`;
      });
      util.safeInnerHTML(container, html);
    } catch (err) {
      console.error("Gagal memuat ucapan:", err);
    }
  };

  // --- FUNGSI KIRIM UCAPAN (TANPA ALERT) ---
  const sendComment = async (button) => {
    const nameInput = document.getElementById("form-name");
    const commentInput = document.getElementById("form-comment");
    const presenceInput = document.getElementById("form-presence");
    const url = document.body.getAttribute("data-url");

    if (!nameInput.value || !commentInput.value) {
      alert("Nama dan Ucapan tidak boleh kosong!");
      return;
    }

    button.disabled = true;
    const originalText = button.innerHTML;
    button.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin me-2"></i>Sending...';

    try {
      await fetch(url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nameInput.value,
          presence: presenceInput.value,
          comment: commentInput.value,
        }),
      });

      // Langsung bersihkan form
      nameInput.value = "";
      commentInput.value = "";
      presenceInput.value = "0";

      // PENTING: Panggil fungsi tampilkan data secara instan tanpa alert
      await renderComments();
    } catch (error) {
      console.error("Error:", error);
      alert("Gagal mengirim ucapan.");
    } finally {
      button.disabled = false;
      button.innerHTML = originalText;
    }
  };

  const slide = async () => {
    const interval = 6000;
    const slides = document.querySelectorAll(".slide-desktop");
    if (!slides || slides.length === 0) return;
    const desktopEl = document
      .getElementById("root")
      ?.querySelector(".d-sm-block");
    if (!desktopEl) return;
    desktopEl.dispatchEvent(new Event("undangan.slide.stop"));
    let index = 0;
    let run = true;
    const loop = async () => {
      if (run) {
        await util.changeOpacity(slides[index], false);
        slides[index].classList.remove("slide-desktop-active");
        index = (index + 1) % slides.length;
        slides[index].classList.add("slide-desktop-active");
        await util.changeOpacity(slides[index], true);
        util.timeOut(loop, interval);
      }
    };
    desktopEl.addEventListener("undangan.slide.stop", () => (run = false));
    util.timeOut(loop, interval);
  };

  const open = (button) => {
    button.disabled = true;
    document.body.scrollIntoView({ behavior: "instant" });
    document.getElementById("root").classList.remove("opacity-0");
    slide();
    theme.spyTop();
    confetti.basicAnimation();
    util.timeOut(confetti.openAnimation, 1500);
    document.dispatchEvent(new Event("undangan.open"));
    util
      .changeOpacity(document.getElementById("welcome"), false)
      .then((el) => el.remove());
  };

  const booting = async () => {
    countDownDate();
    showGuestName();
    renderComments(); // Load komentar saat pertama kali dibuka
    await util.changeOpacity(document.getElementById("welcome"), true);
    await util
      .changeOpacity(document.getElementById("loading"), false)
      .then((el) => el.remove());
  };

  const pageLoaded = () => {
    lang.init();
    offline.init();
    progress.init();
    config = storage("config");
    information = storage("information");
    const vid = video.init();
    const img = image.init();
    const aud = audio.init();
    window.addEventListener("resize", util.debounce(slide));
    document.addEventListener("undangan.progress.done", () => booting());
    vid.load();
    img.load();
    aud.load();
    loader({
      confetti: document.body.getAttribute("data-confetti") === "true",
    }).then(() => progress.complete("libs"));
  };

  const init = () => {
    theme.init();
    session.init();
    window.addEventListener("load", () => {
      pool.init(pageLoaded, ["image", "video", "audio", "libs", "gif"]);
    });
    return {
      util,
      theme,
      guest: {
        open,
        send: sendComment,
      },
    };
  };

  return { init };
})();
