// ===== NAVBAR SCROLL =====
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 40);
});

// ===== HAMBURGER =====
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');
if (hamburger) {
  hamburger.addEventListener('click', () => {
    navLinks?.classList.toggle('open');
    hamburger.classList.toggle('active');
  });
}

// ===== CURSOR SPARKLE EFFECT =====
let lastSparkleTime = 0;
const SPARKLE_INTERVAL = 30; // ms

window.addEventListener('mousemove', (e) => {
  const now = Date.now();
  if (now - lastSparkleTime < SPARKLE_INTERVAL) return;
  lastSparkleTime = now;

  const sparkle = document.createElement('div');
  sparkle.className = 'sparkle';
  
  // Center the sparkle on the cursor
  const x = e.clientX;
  const y = e.clientY;
  
  sparkle.style.left = `${x}px`;
  sparkle.style.top = `${y}px`;
  
  // Add slight random offset to movement
  const moveX = (Math.random() - 0.5) * 40;
  const moveY = (Math.random() - 0.5) * 40;
  sparkle.style.setProperty('--move-x', `${moveX}px`);
  sparkle.style.setProperty('--move-y', `${moveY}px`);

  document.body.appendChild(sparkle);

  // Remove element after animation ends to keep DOM clean
  sparkle.addEventListener('animationend', () => sparkle.remove());
});

// ===== TOAST NOTIFICATIONS =====
window.showToast = function(message, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  const icon = type === 'success' ? '✅' : type === 'error' ? '⚠️' : 'ℹ️';
  toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
  
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.classList.add('closing');
    toast.addEventListener('animationend', () => toast.remove());
  }, 4000);
};

// ===== MODALS AUTO-INJECTION =====
function injectModals() {
  if (!document.getElementById('infoModal')) {
    const infoHtml = `
      <div id="infoModal" class="modal hidden">
        <div class="modal-card">
          <button class="modal-close" id="infoModalClose">&times;</button>
          <div class="modal-icon" id="infoModalIcon">ℹ️</div>
          <h2 id="infoModalTitle">Information</h2>
          <p id="infoModalContent"></p>
          <button class="btn btn-primary" id="infoModalAction">Got it, thanks!</button>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', infoHtml);
  }
  if (!document.getElementById('qrModal')) {
    const qrHtml = `
      <div id="qrModal" class="modal hidden">
        <div class="modal-card qr-card">
          <button class="modal-close" id="qrModalClose">&times;</button>
          <div class="qr-content">
            <div class="qr-placeholder">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://foodbridge.org" alt="QR Code" />
            </div>
            <h3>Share the Bridge</h3>
            <p>Scan to download our mobile app or share this platform with someone who can help.</p>
            <div class="qr-actions">
              <button class="btn btn-secondary" onclick="navigator.clipboard.writeText(window.location.href); window.showToast('Link copied!', 'success')">Copy Link</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', qrHtml);
  }
}
injectModals();

// Re-bind listeners after injection
const qrBtn = document.getElementById('qrBtn');
const qrModal = document.getElementById('qrModal');
const qrModalClose = document.getElementById('qrModalClose');

qrBtn?.addEventListener('click', () => qrModal?.classList.remove('hidden'));
qrModalClose?.addEventListener('click', () => qrModal?.classList.add('hidden'));
qrModal?.addEventListener('click', (e) => {
  if (e.target.id === 'qrModal') qrModal.classList.add('hidden');
});

const infoModal = document.getElementById('infoModal');
const infoModalClose = document.getElementById('infoModalClose');
const infoModalAction = document.getElementById('infoModalAction');

infoModalClose?.addEventListener('click', () => infoModal?.classList.add('hidden'));
infoModalAction?.addEventListener('click', () => infoModal?.classList.add('hidden'));
infoModal?.addEventListener('click', (e) => {
  if (e.target.id === 'infoModal') infoModal.classList.add('hidden');
});

window.showInfo = function(data) {
  if (!infoModal || !data) return;
  document.getElementById('infoModalIcon').textContent = data.icon;
  document.getElementById('infoModalTitle').textContent = data.title;
  document.getElementById('infoModalContent').textContent = data.content;
  infoModal.classList.remove('hidden');
};

// ===== DATA PERSISTENCE HELPERS =====
window.API_URL = '/api'; // Use relative paths for better portability

// ===== FOOTER INTERACTIVITY =====
const footerInfo = {
  'NGO Portal': 'A dedicated dashboard for NGOs to manage their claims, track impact, and manage volunteer pickups.',
  'Shelter Directory': 'A verified list of all shelters and community kitchens in our network, categorized by city and capacity.',
  'Impact Reports': 'Monthly and annual reports detailing meals saved, carbon footprint reduction, and community growth.',
  'Partner with Us': 'Corporate and restaurant partnership programs for tax benefits and sustainability certifications.',
  'About FoodBridge': 'Learn about our mission to end food waste in India through technology and community action.',
  'Blog': 'Stories of impact, zero-waste tips, and updates from our engineering and ground teams.',
  'Privacy Policy': 'How we protect your data and ensure the security of our donors and recipients.',
  'Terms of Service': 'The guidelines for using our platform, including food safety standards and volunteer conduct.'
};

document.querySelectorAll('.footer-col a').forEach(a => {
  const href = a.getAttribute('href');
  if (href === '#' || href === '') {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const text = a.textContent;
      if (footerInfo[text]) window.showToast(footerInfo[text], 'info');
      else window.showToast(`Information about ${text} is coming soon!`, 'info');
    });
  }
});

document.querySelectorAll('.footer-social a').forEach(a => {
  a.addEventListener('click', (e) => {
    e.preventDefault();
    const platform = a.getAttribute('aria-label');
    window.showToast(`Follow our ${platform} for daily rescue stories and zero-waste tips!`, 'info');
  });
});

// ===== PAGE-SPECIFIC INITIALIZATIONS =====
const counters = document.querySelectorAll('.counter, .stat-num');
if (counters.length > 0) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });
  counters.forEach(c => io.observe(c));
}

function animateCounter(el) {
  const target = parseInt(el.dataset.target) || 0;
  if (target === 0) return;
  const duration = 1800;
  const start = performance.now();
  function tick(now) {
    const pct = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - pct, 3);
    el.textContent = Math.floor(ease * target).toLocaleString();
    if (pct < 1) requestAnimationFrame(tick);
    else el.textContent = target.toLocaleString();
  }
  requestAnimationFrame(tick);
}

document.querySelectorAll('.hiw-step, .impact-card').forEach(el => {
  el.addEventListener('click', () => {
    if (window.homeInfoData && window.homeInfoData[el.id]) {
      window.showInfo(window.homeInfoData[el.id]);
    }
  });
});
