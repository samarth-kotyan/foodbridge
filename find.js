const API_URL = window.API_URL || '/api';
let NEARBY = [];

async function fetchNearby() {
  try {
    const res = await fetch(`${API_URL}/donations`);
    if (res.ok) {
      const allDonations = await res.json();
      NEARBY = allDonations.filter(u => u.status === 'available').map(u => ({
        ...u,
        area: u.area || u.address || u.city || 'Your Area',
        dist: u.dist || +(Math.random() * 5 + 0.5).toFixed(1),
        isUserPost: true
      }));
    }
  } catch(err) {
    console.error("Error fetching nearby", err);
  }
}

// ── Search Persistence ──────────────────────────────────────────────────────
function saveSearchToLocal() {
  const data = {
    loc: document.getElementById('findLocation').value,
    veg: document.getElementById('chkVeg').checked,
    nonveg: document.getElementById('chkNonveg').checked,
    mixed: document.getElementById('chkMixed').checked,
    sort: document.getElementById('sortBy').value
  };
  localStorage.setItem('last_search', JSON.stringify(data));
}

function loadSearchFromLocal() {
  const saved = localStorage.getItem('last_search');
  if (saved) {
    const data = JSON.parse(saved);
    if (document.getElementById('findLocation')) document.getElementById('findLocation').value = data.loc;
    if (document.getElementById('chkVeg')) document.getElementById('chkVeg').checked = data.veg;
    if (document.getElementById('chkNonveg')) document.getElementById('chkNonveg').checked = data.nonveg;
    if (document.getElementById('chkMixed')) document.getElementById('chkMixed').checked = data.mixed;
    if (document.getElementById('sortBy')) document.getElementById('sortBy').value = data.sort;
    sortKey = data.sort;
  }
}

document.querySelectorAll('#findLocation, #chkVeg, #chkNonveg, #chkMixed, #sortBy').forEach(el => {
  el?.addEventListener('change', saveSearchToLocal);
  el?.addEventListener('input', saveSearchToLocal);
});
loadSearchFromLocal();
let sortKey = 'distance';

function getFilteredAndSorted() {
  const cityQuery = document.getElementById('findLocation').value.toLowerCase().trim();
  const showVeg = document.getElementById('chkVeg').checked;
  const showNonVeg = document.getElementById('chkNonveg').checked;
  const showMixed = document.getElementById('chkMixed').checked;
  
  let filtered = NEARBY.filter(f => {
    // Filter by location
    const matchLocation = !cityQuery || 
                         f.area.toLowerCase().includes(cityQuery) || 
                         f.city?.toLowerCase().includes(cityQuery);
    
    // Filter by type
    let matchType = false;
    if (f.type === 'Veg' && showVeg) matchType = true;
    if (f.type === 'Non-Veg' && showNonVeg) matchType = true;
    if (f.type === 'Mixed' && showMixed) matchType = true;
    
    return matchLocation && matchType;
  });

  return filtered.sort((a, b) => {
    if (sortKey === 'distance') return a.dist - b.dist;
    if (sortKey === 'qty')      return b.qty - a.qty;
    if (sortKey === 'time')     return a.mins - b.mins;
    return 0;
  });
}

async function renderResults() {
  if (NEARBY.length === 0) await fetchNearby();
  const list = document.getElementById('resultList');
  const data = getFilteredAndSorted();
  document.getElementById('resultCount').textContent = `Showing ${data.length} listings`;
  
  if (data.length === 0) {
    list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted);width:100%;">No food matches your search. Try adjusting the filters.</div>';
    return;
  }
  
  list.innerHTML = data.map(f => {
    const loc = f.area || f.city || '—';
    const pickupTime = f.pickupFrom ? ` &nbsp;•&nbsp; ⏱️ ${f.pickupFrom}–${f.pickupTo}` : '';
    const newBadge = f.isUserPost ? '<span class="ri-new-badge">🆕 Just Posted</span>' : '';
    const contactLine = f.contact ? `<span>📞 ${f.contact.split('|')[0].trim()}</span>` : '';
    return `
    <div class="result-item ${f.isUserPost ? 'user-post-item' : ''}">
      <div class="ri-emoji">${f.emoji}</div>
      <div class="ri-body">
        <div class="ri-name">${f.name} ${newBadge}</div>
        <div class="ri-meta">
          <span>📦 ~${f.qty} portions</span>
          <span>📍 ${loc}</span>
          <span>⏰ ${f.mins} min left${pickupTime}</span>
          <span>🏠 ${f.source}</span>
          ${contactLine}
        </div>
        <div class="ri-tags">
          <span class="ri-tag">${f.type}</span>
          <span class="ri-tag">🟢 Available</span>
        </div>
      </div>
      <div class="ri-right">
        <span class="ri-dist">${f.dist} km</span>
        <button class="ri-claim-btn" onclick="claimResult('${f.id}', this)">Claim →</button>
      </div>
    </div>`;
  }).join('');
}

window.claimResult = async function(id, btn) {
  btn.disabled = true;
  btn.textContent = '⏳ Claiming...';
  
  try {
    const res = await fetch('http://localhost:5000/api/donations/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id })
    });
    
    if (res.ok) {
      btn.textContent = '✅ Claimed';
      // Refresh list
      await fetchNearby();
      // Render after 1.5s so they see the checked state
      setTimeout(renderResults, 1500);
      window.showToast('Food claimed successfully!', 'success');
    } else {
      const err = await res.json();
      window.showToast(err.error || 'Failed to claim', 'error');
      btn.disabled = false;
      btn.textContent = 'Claim →';
    }
  } catch(err) {
    console.error(err);
    window.showToast('Server error', 'error');
    btn.disabled = false;
    btn.textContent = 'Claim →';
  }
};

document.getElementById('sortBy')?.addEventListener('change', (e) => {
  sortKey = e.target.value;
  renderResults();
});

document.getElementById('radiusSlider')?.addEventListener('input', (e) => {
  document.getElementById('radiusVal').textContent = e.target.value + ' km';
});

document.getElementById('findGeoBtn')?.addEventListener('click', () => {
  const btn = document.getElementById('findGeoBtn');
  if (!navigator.geolocation) { btn.textContent = '❌ Not supported'; return; }
  btn.textContent = '📡 Locating…';
  navigator.geolocation.getCurrentPosition(
    () => { btn.textContent = '✅ Location Detected'; document.getElementById('findLocation').value = 'Current Location'; },
    () => { btn.textContent = '❌ Failed'; }
  );
});

document.getElementById('findBtn')?.addEventListener('click', async () => {
  const btn = document.getElementById('findBtn');
  const origText = btn.innerHTML;
  btn.innerHTML = '⏳ Searching...';
  btn.disabled = true;
  
  try {
    await fetchNearby();
    renderResults();
    window.showToast('Search updated!', 'success');
  } catch(err) {
    window.showToast('Search failed', 'error');
  } finally {
    btn.innerHTML = origText;
    btn.disabled = false;
  }
});

// Alert modal
document.getElementById('registerAlertBtn')?.addEventListener('click', () => {
  document.getElementById('alertModal').classList.remove('hidden');
});
document.getElementById('alertModalClose')?.addEventListener('click', () => {
  document.getElementById('alertModal').classList.add('hidden');
});
document.getElementById('confirmAlert')?.addEventListener('click', async () => {
  const name  = document.getElementById('alertName').value.trim();
  const phone = document.getElementById('alertPhone').value.trim();
  const email = document.getElementById('alertEmail').value.trim();
  const type  = document.getElementById('alertType').value;
  
  document.getElementById('alertName').style.borderColor  = name  ? '' : 'var(--orange)';
  document.getElementById('alertPhone').style.borderColor = phone ? '' : 'var(--orange)';
  if (!name || !phone) {
    window.showToast('Please fill all required fields', 'error');
    return;
  }
  
  const btn = document.getElementById('confirmAlert');
  const origText = btn.innerHTML;
  btn.innerHTML = '⏳ Registering...';
  btn.disabled = true;

  try {
    const res = await fetch('http://localhost:5000/api/alerts/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, type })
    });
    
    if (res.ok) {
      document.getElementById('alertModal').classList.add('hidden');
      const rp = document.querySelector('.register-panel');
      if (rp) rp.innerHTML = '<div class="rp-icon">✅</div><h3>Alerts Enabled!</h3><p>You\'ll be notified when food becomes available near you.</p>';
      window.showToast('You are now registered for alerts!', 'success');
    } else {
      const err = await res.json();
      window.showToast(err.error || 'Failed to register', 'error');
    }
  } catch(err) {
    console.error(err);
    window.showToast('Server error', 'error');
  } finally {
    btn.innerHTML = origText;
    btn.disabled = false;
  }
});

renderResults();
