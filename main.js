// Mağaza bağlantıları: uygulama yayına girince adresi buraya yaz; boşken düğme "Yakında" görünür.
const MAGAZA = {
  ios: "https://apps.apple.com/tr/app/agros-kapinda/id6813745228",
  android: "https://play.google.com/store/apps/details?id=app.agrosjet.yemek",
};

const IKON = {
  ios: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.37 12.5c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.54 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.14.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.3-3.5M14.2 6.06c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.67-.92 2.66.97.08 1.96-.49 2.56-1.21"/></svg>',
  android: '<svg viewBox="0 0 24 24"><path fill="#00D7FE" d="M3.6 2.3c-.2.2-.3.6-.3 1v17.4c0 .4.1.8.3 1l9.7-9.7z"/><path fill="#FFCE00" d="m16.5 15.3-3.2-3.3 3.2-3.3 3.9 2.2c1.1.6 1.1 1.7 0 2.3z"/><path fill="#FF3A44" d="M16.5 15.3 13.3 12l-9.7 9.7c.4.4 1 .4 1.7 0z"/><path fill="#00F076" d="M16.5 8.7 5.3 2.3c-.7-.4-1.3-.4-1.7 0l9.7 9.7z"/></svg>',
};

function magazaDugmesi(tur) {
  const url = MAGAZA[tur];
  const el = document.createElement(url ? "a" : "span");
  el.className = "magaza" + (url ? "" : " yakinda");
  if (url) { el.href = url; el.rel = "noopener"; }
  else el.setAttribute("aria-label", (tur === "ios" ? "App Store" : "Google Play") + " — yakında");
  el.innerHTML = IKON[tur] + (tur === "ios"
    ? "<span><small>Download on the</small><b>App Store</b></span>"
    : "<span><small>GET IT ON</small><b>Google Play</b></span>");
  return el;
}

document.querySelectorAll("[data-magazalar]").forEach((kap) => {
  kap.append(magazaDugmesi("ios"), magazaDugmesi("android"));
});

document.querySelectorAll("[data-yil]").forEach((s) => { s.textContent = new Date().getFullYear(); });

// Üst bar: kaydırınca alt çizgi
const ust = document.getElementById("ust");
const ustGuncelle = () => ust.classList.toggle("kaydi", window.scrollY > 8);
window.addEventListener("scroll", ustGuncelle, { passive: true });
ustGuncelle();

// Görünür olunca beliren bölümler
const belirenler = document.querySelectorAll(".bolum-bas, .grup-baslik, .hizmet, .adimlar li, .neden-sol, .neden-liste li, .isletme-kart, .indir-ic, .takip-metin, .ilan-metin");
if ("IntersectionObserver" in window) {
  belirenler.forEach((el) => el.classList.add("belir"));
  const gozcu = new IntersectionObserver((girdiler) => {
    girdiler.forEach((g) => {
      if (g.isIntersecting) { g.target.classList.add("gorundu"); gozcu.unobserve(g.target); }
    });
  }, { threshold: 0.15 });
  belirenler.forEach((el) => gozcu.observe(el));
}

// Başlıkta dönen kelime: Yemek mi lazım? → Market mi lazım? …
const donen = document.querySelector("[data-donen]");
if (donen && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const kelimeler = donen.dataset.donen.split(",");
  let sira = 0;
  setInterval(() => {
    donen.classList.remove("gir");
    donen.classList.add("cik");
    setTimeout(() => {
      sira = (sira + 1) % kelimeler.length;
      donen.textContent = kelimeler[sira];
      donen.classList.remove("cik");
      donen.classList.add("gir");
    }, 320);
  }, 2200);
}

// İşletme başvurusu: AgrosJet.net'in başvuru servisine gider (AgrosJet.app "Başvurular"da "Kapında" rozetiyle görünür).
// Güvenlik sorusu sunucudan gelir, tek kullanımlıktır; her gönderimden sonra yenisi alınır.
const BASVURU_API = "https://agrosjetcom-backend-production.up.railway.app/api";
const form = document.getElementById("basvuru");
if (form) {
  const mesaj = form.querySelector(".basvuru-mesaj");
  const soruYeri = form.querySelector("[data-soru]");
  const dugme = form.querySelector(".basvuru-gonder");
  let soruKimligi = null;

  const mesajGoster = (metin) => { mesaj.textContent = metin; mesaj.hidden = !metin; };

  const yeniSoru = async () => {
    soruKimligi = null;
    soruYeri.textContent = "…";
    form.captcha_answer.value = "";
    try {
      const r = await fetch(`${BASVURU_API}/captcha/generate`);
      if (!r.ok) throw new Error();
      const v = await r.json();
      soruKimligi = v.captcha_id;
      soruYeri.textContent = v.question;
    } catch {
      soruYeri.textContent = "yüklenemedi";
    }
  };

  let soruIstendi = false;
  const soruyuHazirla = () => { if (!soruIstendi) { soruIstendi = true; yeniSoru(); } };
  // Sunucu uykudaysa ilk soru gecikebilir: form ekrana yaklaşınca iste
  if ("IntersectionObserver" in window) {
    const g = new IntersectionObserver((e) => { if (e[0].isIntersecting) { soruyuHazirla(); g.disconnect(); } }, { rootMargin: "600px" });
    g.observe(form);
  } else soruyuHazirla();
  form.addEventListener("focusin", soruyuHazirla);

  // İl / ilçe listeden seçilir: il adı AgrosJet'teki şehir adıyla birebir eşleşsin (başvuru doğru ilin paneline düşer)
  const ilSec = form.province, ilceSec = form.district;
  const secenek = (deger, metin = deger) => { const o = document.createElement("option"); o.value = deger; o.textContent = metin; return o; };
  let iller = null;
  fetch("/iller.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((v) => {
    iller = v;
    ilSec.append(...Object.keys(v).map((il) => secenek(il)));
  }).catch(() => { ilSec.replaceChildren(secenek("", "Yüklenemedi, sayfayı yenile")); });
  ilSec.addEventListener("change", () => {
    const ilceler = (iller && iller[ilSec.value]) || [];
    ilceSec.replaceChildren(secenek("", ilSec.value ? "Seç" : "Önce il seç"), ...ilceler.map((x) => secenek(x)));
    ilceSec.disabled = !ilceler.length;
  });

  form.addEventListener("input", (e) => e.target.classList.remove("hatali"));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    mesajGoster("");
    const zorunlu = [...form.querySelectorAll("[required]")];
    const eksik = zorunlu.filter((el) => (el.type === "checkbox" ? !el.checked : !el.value.trim()));
    zorunlu.forEach((el) => el.classList.toggle("hatali", eksik.includes(el)));
    const rakam = form.phone.value.replace(/\D/g, "");
    if (eksik.length) {
      mesajGoster(eksik.some((el) => el.type === "checkbox") && eksik.length === 1
        ? "Devam etmek için onay kutusunu işaretle." : "Lütfen işaretli alanları doldur.");
      eksik[0].focus();
      return;
    }
    if (rakam.length < 10) {
      form.phone.classList.add("hatali");
      mesajGoster("Telefon numarasını kontrol et.");
      form.phone.focus();
      return;
    }
    if (!soruKimligi) { await yeniSoru(); mesajGoster("Güvenlik sorusu yenilendi, lütfen cevapla."); return; }

    const deger = (ad) => form[ad].value.trim();
    const veri = {
      source: "kapinda",
      restaurant_name: deger("restaurant_name"), business_type: deger("business_type"),
      contact_name: deger("contact_name"), phone: deger("phone"),
      province: deger("province"), district: deger("district"), address: deger("address"),
      note: deger("note") || null,
      captcha_id: soruKimligi, captcha_answer: parseInt(deger("captcha_answer"), 10),
      website: form.website.value,
    };

    dugme.disabled = true;
    dugme.textContent = "Gönderiliyor…";
    try {
      const r = await fetch(`${BASVURU_API}/applications/restaurant`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(veri),
      });
      if (r.ok) {
        form.hidden = true;
        const tamam = document.getElementById("basvuru-tamam");
        tamam.hidden = false;
        tamam.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const hata = await r.json().catch(() => ({}));
      if (r.status === 400 || r.status === 429) mesajGoster(typeof hata.detail === "string" ? hata.detail : "Başvuru gönderilemedi.");
      else mesajGoster("Bilgileri kontrol edip tekrar dene.");
      if (r.status === 400) form.captcha_answer.classList.add("hatali");
    } catch {
      mesajGoster("Bağlantı kurulamadı. Biraz sonra tekrar dene ya da info@agrostech.net adresine yaz.");
    } finally {
      dugme.disabled = false;
      dugme.textContent = "Başvuruyu gönder";
    }
    yeniSoru(); // soru tek kullanımlık: hatalı denemeden sonra yenisi
  });
}

/* ───────── Çerez bildirimi ─────────
   Site yalnız zorunlu teknik depolama kullanır (izleme/reklam çerezi yok). Bildirim bir kez gösterilir;
   "Kabul et" seçimi tarayıcıda saklanır. İleride analiz aracı eklenirse onaya bağlanmalı. */
(() => {
  const ANAHTAR = "agk_cerez_onay";
  try { if (localStorage.getItem(ANAHTAR)) return; } catch { return; }
  const kutu = document.createElement("div");
  kutu.className = "cerez";
  kutu.setAttribute("role", "dialog");
  kutu.setAttribute("aria-label", "Çerez bildirimi");
  kutu.innerHTML =
    '<p>Sitemiz yalnızca çalışması için gerekli teknik çerezleri kullanır; izleme veya reklam çerezi kullanılmaz. Ayrıntılar için <a href="/gizlilik">Gizlilik Sözleşmesi</a>.</p>' +
    '<button type="button" class="dugme dugme-turuncu">Kabul et</button>';
  kutu.querySelector("button").addEventListener("click", () => {
    try { localStorage.setItem(ANAHTAR, new Date().toISOString()); } catch {}
    kutu.classList.remove("acik");
    setTimeout(() => kutu.remove(), 250);
  });
  document.body.appendChild(kutu);
  requestAnimationFrame(() => kutu.classList.add("acik"));
})();
