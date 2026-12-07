const $ = id => document.getElementById(id);
let db = null;
let currentUser = null;
let currentRows = [];
const bucket = "product-images";
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const money = n => new Intl.NumberFormat("tr-TR", {style:"currency",currency:"TRY",maximumFractionDigits:0}).format(Number(n)||0);

function setMessage(id, text, good=false){ const el=$(id); el.textContent=text; el.style.color=good?"#16803c":"#b42318"; }
function configured(){ return window.supabase && window.SUPABASE_URL && window.SUPABASE_ANON_KEY && !window.SUPABASE_URL.includes("BURAYA") && !window.SUPABASE_ANON_KEY.includes("BURAYA"); }
if (!configured()) setMessage("loginMessage", "Önce supabase-config.js dosyasına Supabase Project URL ve anon key bilgilerini eklemelisin.");
else { db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY); db.auth.getSession().then(({data})=>{if(data.session) showDashboard(data.session.user);}); }

async function showDashboard(user){ currentUser=user; $("loginPanel").hidden=true; $("dashboard").hidden=false; await loadAdminListings(); await loadAdminReviews(); }
async function loadAdminListings(){
  const {data,error}=await db.from("listings").select("*").order("created_at",{ascending:false});
  if(error){$("adminListings").innerHTML=`<p class="message">${escapeHtml(error.message)}</p>`;return;}
  currentRows=data||[]; $("listingCount").textContent=`${currentRows.length} ilan`;
  if(!currentRows.length){$("adminListings").innerHTML='<p class="muted">Henüz ilan eklemedin.</p>';return;}
  $("adminListings").innerHTML=currentRows.map(row=>`<article class="admin-item"><img src="${escapeHtml(row.images?.[0]||"images.jpeg")}" alt=""><div class="admin-item-main"><strong>${escapeHtml(row.title)}</strong><span>${money(row.price)} · ${escapeHtml(row.category)} · <span class="${row.is_sold?'sold-label':''}">${row.is_sold?'Satıldı':'Satışta'}</span></span></div><div class="item-actions"><button data-edit="${escapeHtml(row.id)}">Düzenle</button><button data-sold="${escapeHtml(row.id)}">${row.is_sold?'Satışa al':'Satıldı'}</button><button class="danger" data-delete="${escapeHtml(row.id)}">Sil</button></div></article>`).join("");
}

$("loginForm").addEventListener("submit",async e=>{e.preventDefault();if(!db)return;setMessage("loginMessage","Giriş yapılıyor...",true);const {data,error}=await db.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});if(error){setMessage("loginMessage","Giriş başarısız: "+error.message);return;}await showDashboard(data.user);});
$("logoutButton").addEventListener("click",async()=>{await db.auth.signOut();currentUser=null;$("dashboard").hidden=true;$("loginPanel").hidden=false;$("password").value="";setMessage("loginMessage","Oturum kapatıldı.",true);});
function resetForm(){ $("listingForm").reset();$("listingId").value="";$("formTitle").textContent="Yeni ilan ekle";$("saveButton").textContent="İlanı yayınla";setMessage("formMessage",""); }
$("resetButton").addEventListener("click",resetForm);

async function uploadImages(files){
  const urls=[];
  for(const file of files){
    if(!file.type.startsWith("image/")) throw new Error("Yalnızca fotoğraf dosyası yükleyebilirsin.");
    if(file.size>8*1024*1024) throw new Error("Her fotoğraf en fazla 8 MB olabilir.");
    const safeName=file.name.toLowerCase().replace(/[^a-z0-9._-]/g,"-");
    const path=`${currentUser.id}/${crypto.randomUUID()}-${safeName}`;
    const {error}=await db.storage.from(bucket).upload(path,file,{upsert:false,contentType:file.type});
    if(error) throw error;
    const {data}=db.storage.from(bucket).getPublicUrl(path);urls.push(data.publicUrl);
  }
  return urls;
}
$("listingForm").addEventListener("submit",async e=>{
  e.preventDefault();setMessage("formMessage","Kaydediliyor...",true);$("saveButton").disabled=true;
  try{
    const id=$("listingId").value;const existing=currentRows.find(x=>String(x.id)===id);
    let images=existing?.images||[];const files=[...$("images").files];if(files.length)images=await uploadImages(files);
    if(!images.length)throw new Error("En az bir ürün fotoğrafı eklemelisin.");
    const payload={title:$("title").value.trim(),category:$("category").value.trim(),price:Number($("price").value),badge:$("badge").value.trim()||"İLAN",condition:$("condition").value.trim(),location:$("location").value.trim(),description:$("description").value.trim(),images,is_sold:$("isSold").checked};
    const result=id?await db.from("listings").update(payload).eq("id",id):await db.from("listings").insert(payload);
    if(result.error)throw result.error;
    resetForm();setMessage("formMessage",id?"İlan güncellendi.":"İlan yayınlandı.",true);await loadAdminListings();
  }catch(error){setMessage("formMessage","Hata: "+error.message);}finally{$("saveButton").disabled=false;}
});

$("adminListings").addEventListener("click",async e=>{
  const edit=e.target.closest("[data-edit]");const sold=e.target.closest("[data-sold]");const del=e.target.closest("[data-delete]");
  if(edit){const row=currentRows.find(x=>String(x.id)===edit.dataset.edit);if(!row)return;$("listingId").value=row.id;$("title").value=row.title;$("category").value=row.category;$("price").value=row.price;$("badge").value=row.badge||"";$("condition").value=row.condition||"";$("location").value=row.location||"";$("description").value=row.description||"";$("isSold").checked=!!row.is_sold;$("formTitle").textContent="İlanı düzenle";$("saveButton").textContent="Değişiklikleri kaydet";$("images").value="";window.scrollTo({top:0,behavior:"smooth"});}
  if(sold){const row=currentRows.find(x=>String(x.id)===sold.dataset.sold);if(!row)return;const {error}=await db.from("listings").update({is_sold:!row.is_sold}).eq("id",row.id);if(error)alert(error.message);else await loadAdminListings();}
  if(del){const row=currentRows.find(x=>String(x.id)===del.dataset.delete);if(!row||!confirm(`“${row.title}” ilanını silmek istediğine emin misin?`))return;const {error}=await db.from("listings").delete().eq("id",row.id);if(error)alert(error.message);else await loadAdminListings();}
});


// Yorum moderasyonu: bu sorgu yalnızca SQL'de tanımlanan yönetici RLS politikasıyla çalışır.
let reviewRows = [];
async function loadAdminReviews() {
  const host = $("adminReviews");
  const { data, error } = await db.from("reviews").select("*").order("created_at", { ascending: false });
  if (error) {
    host.innerHTML = `<p class="message">Yorumlar alınamadı: ${escapeHtml(error.message)}<br>REVIEWS_SETUP.sql dosyasındaki SQL'i çalıştırdığını kontrol et.</p>`;
    return;
  }
  reviewRows = data || [];
  $("reviewCount").textContent = `${reviewRows.length} yorum`;
  if (!reviewRows.length) {
    host.innerHTML = '<p class="muted">Henüz yorum gönderilmemiş.</p>';
    return;
  }
  host.innerHTML = reviewRows.map(row => `
    <article class="admin-review">
      <div class="admin-review-head">
        <div><strong>${escapeHtml(row.name)}</strong><span class="admin-review-stars">${"★".repeat(Number(row.rating))}${"☆".repeat(5-Number(row.rating))}</span></div>
        <span class="review-status status-${escapeHtml(row.status)}">${row.status === "pending" ? "Onay bekliyor" : row.status === "approved" ? "Yayında" : "Reddedildi"}</span>
      </div>
      <p>${escapeHtml(row.comment)}</p>
      <small>${row.created_at ? new Date(row.created_at).toLocaleString("tr-TR") : ""}</small>
      <div class="item-actions">
        ${row.status !== "approved" ? `<button data-review-approve="${escapeHtml(row.id)}">Onayla ve yayınla</button>` : ""}
        ${row.status !== "rejected" ? `<button data-review-reject="${escapeHtml(row.id)}">Reddet</button>` : ""}
        <button class="danger" data-review-delete="${escapeHtml(row.id)}">Sil</button>
      </div>
    </article>`).join("");
}

$("adminReviews").addEventListener("click", async event => {
  const approve = event.target.closest("[data-review-approve]");
  const reject = event.target.closest("[data-review-reject]");
  const del = event.target.closest("[data-review-delete]");
  const action = approve || reject || del;
  if (!action) return;
  const row = reviewRows.find(item => String(item.id) === action.dataset.reviewApprove ||
    String(item.id) === action.dataset.reviewReject || String(item.id) === action.dataset.reviewDelete);
  if (!row) return;
  if (del && !confirm(`“${row.name}” adlı kişinin yorumunu kalıcı olarak silmek istiyor musun?`)) return;
  let result;
  if (approve) result = await db.from("reviews").update({ status: "approved" }).eq("id", row.id);
  else if (reject) result = await db.from("reviews").update({ status: "rejected" }).eq("id", row.id);
  else result = await db.from("reviews").delete().eq("id", row.id);
  if (result.error) { alert("İşlem başarısız: " + result.error.message); return; }
  await loadAdminReviews();
});
