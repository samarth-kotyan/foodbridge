document.addEventListener('DOMContentLoaded', () => {
  console.log("Donate script initialized");
  
  const steps = [
    document.getElementById('formStep1'),
    document.getElementById('formStep2'),
    document.getElementById('formStep3'),
    document.getElementById('formSuccess')
  ];
  const psEls = [
    document.getElementById('ps1'),
    document.getElementById('ps2'),
    document.getElementById('ps3')
  ];
  const lines = document.querySelectorAll('.ps-line');

  const API_URL = window.API_URL || '/api';
  
  // ── Auto-save to localStorage ──────────────────────────────────────────────
  const formFields = ['foodName', 'foodQty', 'foodType', 'foodSource', 'allergens', 'foodDesc', 'address', 'city', 'pincode', 'pickupFrom', 'pickupTo', 'contactName', 'contactPhone', 'contactEmail'];
  
  function saveToLocal() {
    const data = {};
    formFields.forEach(id => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    localStorage.setItem('donate_form_data', JSON.stringify(data));
  }

  function loadFromLocal() {
    const saved = localStorage.getItem('donate_form_data');
    if (saved) {
      const data = JSON.parse(saved);
      formFields.forEach(id => {
        const el = document.getElementById(id);
        if (el && data[id]) el.value = data[id];
      });
      if (data.foodName || data.address) console.log("Restored saved donation draft");
    }
  }

  formFields.forEach(id => {
    document.getElementById(id)?.addEventListener('input', saveToLocal);
    document.getElementById(id)?.addEventListener('change', saveToLocal);
  });

  loadFromLocal();

function goTo(idx) {
  steps.forEach((s, i) => s.classList.toggle('active', i === idx));
  psEls.forEach((p, i) => {
    p.classList.toggle('active', i === idx);
    p.classList.toggle('done', i < idx);
  });
  lines.forEach((l, i) => l.classList.toggle('done', i < idx));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Inline error helper ──────────────────────────────────────────────────────
function showError(inputId, msg) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.classList.add('input-error');
  let err = el.parentElement.querySelector('.field-error');
  if (!err) {
    err = document.createElement('span');
    err.className = 'field-error';
    el.parentElement.appendChild(err);
  }
  err.textContent = msg;
}
function clearErrors() {
  document.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
  document.querySelectorAll('.field-error').forEach(el => el.remove());
}

// ── Step 1 → 2 ───────────────────────────────────────────────────────────────
document.getElementById('step1Next')?.addEventListener('click', () => {
  clearErrors();
  let valid = true;
  const name = document.getElementById('foodName').value.trim();
  const qty  = document.getElementById('foodQty').value;
  const type = document.getElementById('foodType').value;
  const src  = document.getElementById('foodSource').value;
  if (!name) { showError('foodName', 'Food name is required'); valid = false; }
  if (!qty)  { showError('foodQty',  'Portions count is required'); valid = false; }
  if (!type) { showError('foodType', 'Please select a food type'); valid = false; }
  if (!src)  { showError('foodSource','Please select a source'); valid = false; }
  if (!valid) return;
  goTo(1);
});

// ── Step 2 → 3 ───────────────────────────────────────────────────────────────
document.getElementById('step2Next')?.addEventListener('click', () => {
  clearErrors();
  let valid = true;
  const addr  = document.getElementById('address').value.trim();
  const city  = document.getElementById('city').value.trim();
  const from  = document.getElementById('pickupFrom').value;
  const to    = document.getElementById('pickupTo').value;
  const cname = document.getElementById('contactName').value.trim();
  const phone = document.getElementById('contactPhone').value.trim();
  if (!addr)  { showError('address',     'Pickup address is required'); valid = false; }
  if (!city)  { showError('city',        'City is required'); valid = false; }
  if (!from)  { showError('pickupFrom',  'Set pickup start time'); valid = false; }
  if (!to)    { showError('pickupTo',    'Set pickup end time'); valid = false; }
  if (!cname) { showError('contactName', 'Contact name is required'); valid = false; }
  if (!phone) { showError('contactPhone','Phone number is required'); valid = false; }
  if (!valid) return;
  buildReview();
  goTo(2);
});

document.getElementById('step2Back')?.addEventListener('click', () => goTo(0));
document.getElementById('step3Back')?.addEventListener('click', () => goTo(1));

function buildReview() {
  const rc = document.getElementById('reviewCard');
  const rows = [
    ['Food',          document.getElementById('foodName').value],
    ['Portions',      document.getElementById('foodQty').value],
    ['Type',          document.getElementById('foodType').value],
    ['Source',        document.getElementById('foodSource').value],
    ['Pickup Address',document.getElementById('address').value + ', ' + document.getElementById('city').value],
    ['Pickup Window', document.getElementById('pickupFrom').value + ' – ' + document.getElementById('pickupTo').value],
    ['Contact',       document.getElementById('contactName').value + ' | ' + document.getElementById('contactPhone').value],
  ];
  rc.innerHTML = rows.map(([k, v]) => `
    <div class="review-row">
      <span class="review-key">${k}</span>
      <span class="review-val">${v || '—'}</span>
    </div>`).join('');
}

// ── Submit & Save to localStorage ────────────────────────────────────────────
document.getElementById('submitBtn')?.addEventListener('click', () => {
  clearErrors();

  // Terms check — inline warning instead of alert
  const termsCheck = document.getElementById('termsCheck');
  const termsWrap  = termsCheck?.closest('.terms-check');
  if (termsCheck && !termsCheck.checked) {
    let err = termsWrap?.querySelector('.field-error');
    if (!err) {
      err = document.createElement('span');
      err.className = 'field-error';
      termsWrap?.appendChild(err);
    }
    err.textContent = '⚠️ You must confirm before posting.';
    termsWrap?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Build listing object
  const FOOD_EMOJIS = {
    'Vegetarian':'🥘','Non-Vegetarian':'🍗','Vegan':'🥦','Mixed':'🍽️'
  };
  const foodType = document.getElementById('foodType').value;
  const listing = {
    id:        'FB-' + Math.floor(1000 + Math.random() * 9000),
    name:      document.getElementById('foodName').value.trim(),
    emoji:     FOOD_EMOJIS[foodType] || '🍱',
    qty:       parseInt(document.getElementById('foodQty').value),
    type:      foodType,
    source:    document.getElementById('foodSource').value,
    address:   document.getElementById('address').value.trim(),
    city:      document.getElementById('city').value.trim(),
    area:      document.getElementById('address').value.trim(),
    pincode:   document.getElementById('pincode').value.trim(),
    pickupFrom:document.getElementById('pickupFrom').value,
    pickupTo:  document.getElementById('pickupTo').value,
    contact:   document.getElementById('contactName').value.trim() + ' | ' + document.getElementById('contactPhone').value.trim(),
    allergens: document.getElementById('allergens').value.trim(),
    desc:      document.getElementById('foodDesc').value.trim(),
    status:    'available',
    mins:      60,
    tags:      [foodType, document.getElementById('foodSource').value],
    dist:      +(Math.random() * 5 + 0.5).toFixed(1),
    postedAt:  new Date().toISOString(),
    isUserPost: true
  };

  const submitBtn = document.getElementById('submitBtn');
  const origText = submitBtn.innerHTML;
  submitBtn.innerHTML = '⏳ Posting...';
  submitBtn.disabled = true;

  // 1. Upload photo if exists
  const photoFile = photoInput.files[0];
  const uploadPromise = photoFile ? uploadPhoto(photoFile) : Promise.resolve(null);

  uploadPromise.then(imageUrl => {
    if (imageUrl) listing.imageUrl = imageUrl;

    // 2. Save to Backend API
    return fetch(`${API_URL}/donations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(listing)
    });
  })
  .then(res => res.json())
  .then(data => {
    // Update success screen
    document.getElementById('listingId').textContent = data.donation.id;
    document.getElementById('notifiedCount').textContent = Math.floor(20 + Math.random() * 60);
    goTo(3);
    localStorage.removeItem('donate_form_data'); // Clear on success
    window.showToast('Donation posted successfully!', 'success');
  })
  .catch(err => {
    console.error(err);
    window.showToast('Failed to post donation', 'error');
  })
  .finally(() => {
    submitBtn.innerHTML = origText;
    submitBtn.disabled = false;
  });
});

async function uploadPhoto(file) {
  const formData = new FormData();
  formData.append('proofImage', file); // API expects proofImage
  try {
    const res = await fetch(`${API_URL}/upload`, {
      method: 'POST',
      body: formData
    });
    if (res.ok) {
      const data = await res.json();
      return data.url;
    }
  } catch (err) {
    console.error("Photo upload failed", err);
  }
  return null;
}

// ── Photo upload ──────────────────────────────────────────────────────────────
const uploadZone  = document.getElementById('uploadZone');
const photoInput  = document.getElementById('photoInput');
const previewImg  = document.getElementById('previewImg');
const uploadInner = document.getElementById('uploadInner');

uploadZone?.addEventListener('click', (e) => {
  if (e.target === previewImg) return;
  photoInput.click();
});
photoInput?.addEventListener('change', () => {
  const file = photoInput.files[0];
  if (file) {
    previewImg.src = URL.createObjectURL(file);
    previewImg.classList.remove('hidden');
    uploadInner.classList.add('hidden');
  }
});
uploadZone?.addEventListener('dragover', (e) => { e.preventDefault(); uploadZone.classList.add('drag'); });
uploadZone?.addEventListener('dragleave', () => uploadZone.classList.remove('drag'));
uploadZone?.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('drag');
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    previewImg.src = URL.createObjectURL(file);
    previewImg.classList.remove('hidden');
    uploadInner.classList.add('hidden');
  }
});

// ── Geolocation ───────────────────────────────────────────────────────────────
document.getElementById('geoBtn')?.addEventListener('click', () => {
  const btn = document.getElementById('geoBtn');
  if (!navigator.geolocation) {
    btn.textContent = '❌ Geolocation not supported';
    return;
  }
  btn.textContent = '📡 Locating…';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      document.getElementById('address').value =
        `Lat: ${pos.coords.latitude.toFixed(5)}, Lng: ${pos.coords.longitude.toFixed(5)}`;
      btn.textContent = '✅ Location Set';
    },
    () => { btn.textContent = '❌ Could not get location'; }
  );
});

  // Hamburger
  document.getElementById('hamburger')?.addEventListener('click', () => {
    document.getElementById('navLinks')?.classList.toggle('open');
  });

}); // End DOMContentLoaded
