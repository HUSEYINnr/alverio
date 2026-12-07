// ALVERİO - Herkese açık ilan vitrini
const CONTACT_PHONE = "905061904314"; // WhatsApp numaranı 90 ile başlayacak şekilde yaz.
const grid = document.getElementById("listingGrid");
const modal = document.getElementById("modalBackdrop");
let listings = [];
let selectedListing = null;
let currentImage = 0;
let supabaseClient = null;

const money = n => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(Number(n) || 0);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));

function showEmptyState(message) {
  grid.innerHTML = `<div class="empty-state"><span>✦</span><h3>${escapeHtml(message)}</h3><p>Yeni ilanlar eklendiğinde burada görünecek.</p></div>`;
}

function renderListings() {
  if (!listings.length) {
    showEmptyState("Henüz listelenecek bir ürün bulunmuyor.");
    return;
  }
  grid.innerHTML = listings.map(item => `
    <article class="listing-card ${item.is_sold ? "is-sold" : ""}" tabindex="0" role="button" data-listing="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.title)} ilanını görüntüle">
      <div class="listing-photo">
        <img src="${escapeHtml(item.images?.[0] || "images.jpeg")}" alt="${escapeHtml(item.title)}" loading="lazy" onerror="this.src='images.jpeg'">
        <span class="photo-badge">${item.is_sold ? "SATILDI" : escapeHtml(item.badge || "İLAN")}</span>
        <span class="photo-count-badge">▧ ${(item.images || []).length} fotoğraf</span>
      </div>
      <div class="listing-info">
        <span class="listing-category">${escapeHtml(item.category)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <div class="listing-meta"><strong class="listing-price">${money(item.price)}</strong><span class="detail-link">İlanı incele <span>→</span></span></div>
      </div>
    </article>`).join("");
}

async function loadListings() {
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY || window.SUPABASE_URL.includes("BURAYA")) {
    showEmptyState("Ürünler hazırlanıyor. Çok yakında burada!");
    return;
  }
  try {
    supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    const { data, error } = await supabaseClient.from("listings").select("*").order("created_at", { ascending: false });
    if (error) throw error;
    listings = data || [];
    renderListings();
  } catch (error) {
    console.error("İlanlar yüklenemedi:", error.message);
    showEmptyState("İlanlar şu anda yüklenemiyor.");
  }
}

function openListing(id) {
  selectedListing = listings.find(item => String(item.id) === String(id));
  if (!selectedListing) return;
  currentImage = 0;
  document.getElementById("detailCategory").textContent = selectedListing.category || "";
  document.getElementById("detailTitle").textContent = selectedListing.title || "";
  document.getElementById("detailPrice").textContent = money(selectedListing.price);
  document.getElementById("detailDescription").textContent = selectedListing.description || "";
  document.getElementById("detailFacts").innerHTML = `<span class="fact-pill">✦ ${escapeHtml(selectedListing.condition || "")}</span><span class="fact-pill">⌖ ${escapeHtml(selectedListing.location || "")}</span>${selectedListing.is_sold ? '<span class="fact-pill sold-pill">SATILDI</span>' : ""}`;
  const phoneText = /^90\d{10}$/.test(CONTACT_PHONE) ? "+" + CONTACT_PHONE : "Telefon belirtilmedi";
  document.getElementById("contactNumberText").textContent = phoneText;
  const message = encodeURIComponent(`Merhaba, Alverio'daki "${selectedListing.title}" ilanınız hakkında bilgi almak istiyorum.`);
  const contactButton = document.getElementById("contactButton");
  contactButton.href = /^90\d{10}$/.test(CONTACT_PHONE) ? `https://wa.me/${CONTACT_PHONE}?text=${message}` : "#";
  contactButton.onclick = /^90\d{10}$/.test(CONTACT_PHONE) ? null : e => { e.preventDefault(); alert("WhatsApp numarasını script.js dosyasındaki CONTACT_PHONE alanına yaz."); };
  contactButton.style.display = selectedListing.is_sold ? "none" : "";
  renderGallery();
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}
function renderGallery() {
  const images = selectedListing.images?.length ? selectedListing.images : ["images.jpeg"];
  const image = images[currentImage];
  const mainImage = document.getElementById("detailImage");
  mainImage.style.opacity = "0.25";
  mainImage.src = image;
  mainImage.alt = selectedListing.title + " fotoğraf " + (currentImage + 1);
  mainImage.onload = () => { mainImage.style.opacity = "1"; };
  mainImage.onerror = () => { mainImage.src = "images.jpeg"; mainImage.style.opacity = "1"; };
  document.getElementById("photoCount").textContent = `${currentImage + 1} / ${images.length}`;
  document.getElementById("galleryThumbs").innerHTML = images.map((src, i) => `<button class="${i === currentImage ? "active" : ""}" data-image="${i}" aria-label="${i+1}. fotoğraf"><img src="${escapeHtml(src)}" alt=""></button>`).join("");
  document.getElementById("prevImage").style.display = images.length > 1 ? "" : "none";
  document.getElementById("nextImage").style.display = images.length > 1 ? "" : "none";
}
function changeImage(direction) {
  const count = selectedListing?.images?.length || 1;
  if (!selectedListing || count < 2) return;
  currentImage = (currentImage + direction + count) % count;
  renderGallery();
}
function closeModal() { modal.classList.remove("open"); document.body.style.overflow = ""; }

grid.addEventListener("click", e => { const card = e.target.closest("[data-listing]"); if (card) openListing(card.dataset.listing); });
grid.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-listing]")) { e.preventDefault(); openListing(e.target.dataset.listing); } });
document.getElementById("prevImage").addEventListener("click", () => changeImage(-1));
document.getElementById("nextImage").addEventListener("click", () => changeImage(1));
document.getElementById("galleryThumbs").addEventListener("click", e => { const thumb = e.target.closest("[data-image]"); if (thumb) { currentImage = Number(thumb.dataset.image); renderGallery(); } });
document.getElementById("modalClose").addEventListener("click", closeModal);
modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", e => { if (!modal.classList.contains("open")) return; if (e.key === "Escape") closeModal(); if (e.key === "ArrowRight") changeImage(1); if (e.key === "ArrowLeft") changeImage(-1); });

// Profil menüsü
const profileTrigger = document.getElementById("profileTrigger");
const profileDropdown = document.getElementById("profileDropdown");
profileTrigger.addEventListener("click", e => { e.stopPropagation(); profileDropdown.classList.toggle("open"); });
profileDropdown.addEventListener("click", e => e.stopPropagation());
document.addEventListener("click", () => profileDropdown.classList.remove("open"));
document.addEventListener("keydown", e => { if (e.key === "Escape") profileDropdown.classList.remove("open"); });


// Müşteri memnuniyeti: yalnızca yönetici tarafından onaylanan yorumlar gösterilir.
let selectedRating = 5;
const reviewForm = document.getElementById("reviewForm");
const reviewMessage = document.getElementById("reviewMessage");
const reviewList = document.getElementById("approvedReviews");
const ratingPicker = document.getElementById("ratingPicker");

function paintRating(value) {
  selectedRating = value;
  document.getElementById("reviewRating").value = String(value);
  ratingPicker.querySelectorAll("button").forEach(button => {
    const active = Number(button.dataset.rating) <= value;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(Number(button.dataset.rating) === value));
  });
}
ratingPicker.querySelectorAll("button").forEach(button => {
  button.addEventListener("click", () => paintRating(Number(button.dataset.rating)));
});
paintRating(5);

function renderApprovedReviews(rows) {
  if (!rows?.length) {
    reviewList.innerHTML = '<p class="reviews-empty">Henüz yayınlanmış bir yorum yok. İlk yorumu sen bırak!</p>';
    return;
  }
  reviewList.innerHTML = rows.map(row => `
    <article class="review-card">
      <div class="review-card-top">
        <strong>${escapeHtml(row.name)}</strong>
        <span class="review-stars" aria-label="${Number(row.rating)} / 5 yıldız">${"★".repeat(Number(row.rating))}${"☆".repeat(5-Number(row.rating))}</span>
      </div>
      <p>${escapeHtml(row.comment)}</p>
      <small>${row.created_at ? new Date(row.created_at).toLocaleDateString("tr-TR") : ""}</small>
    </article>`).join("");
}

async function loadApprovedReviews() {
  if (!supabaseClient) return;
  try {
    const { data, error } = await supabaseClient
      .from("reviews").select("id,name,rating,comment,created_at")
      .eq("status", "approved").order("created_at", { ascending: false });
    if (error) throw error;
    renderApprovedReviews(data || []);
  } catch (error) {
    console.error("Yorumlar yüklenemedi:", error.message);
    reviewList.innerHTML = '<p class="reviews-empty">Yorumlar şu anda yüklenemiyor.</p>';
  }
}

reviewForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (!supabaseClient) {
    reviewMessage.textContent = "Yorum göndermek şu anda kullanılamıyor.";
    return;
  }
  const name = document.getElementById("reviewName").value.trim();
  const comment = document.getElementById("reviewComment").value.trim();
  const submit = document.getElementById("reviewSubmit");
  if (!name || !comment) return;
  submit.disabled = true;
  reviewMessage.textContent = "Yorumun gönderiliyor...";
  try {
    const { error } = await supabaseClient.from("reviews").insert({
      name, rating: selectedRating, comment, status: "pending"
    });
    if (error) throw error;
    reviewForm.reset();
    paintRating(5);
    reviewMessage.textContent = "Teşekkürler! Yorumun yönetici onayına gönderildi.";
  } catch (error) {
    console.error("Yorum gönderilemedi:", error.message);
    reviewMessage.textContent = "Yorum gönderilemedi. Lütfen biraz sonra tekrar dene.";
  } finally {
    submit.disabled = false;
  }
});

loadListings();
loadApprovedReviews();
