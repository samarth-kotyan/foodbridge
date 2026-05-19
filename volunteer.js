document.addEventListener('DOMContentLoaded', () => {
  console.log("Volunteer script initialized");
  
  const API_URL = window.API_URL || '/api';
  
  let volState = {
    wallet: 0,
    points: 0,
    deliveries: 0,
    activeTask: null,
    isRegistered: false,
    history: []
  };

  const volFields = ['vName', 'vPhone', 'vEmail', 'vCity'];
  function saveVolToLocal() {
    const data = {};
    volFields.forEach(id => {
      const el = document.getElementById(id);
      if (el) data[id] = el.value;
    });
    localStorage.setItem('vol_form_data', JSON.stringify(data));
  }
  function loadVolFromLocal() {
    const saved = localStorage.getItem('vol_form_data');
    if (saved) {
      const data = JSON.parse(saved);
      volFields.forEach(id => {
        const el = document.getElementById(id);
        if (el && data[id]) el.value = data[id];
      });
    }
  }
  volFields.forEach(id => {
    document.getElementById(id)?.addEventListener('input', saveVolToLocal);
  });
  loadVolFromLocal();

document.getElementById('volSubmitBtn')?.addEventListener('click', async (e) => {
  e.preventDefault();
  const name = document.getElementById('vName').value.trim();
  const phone = document.getElementById('vPhone').value.trim();
  const email = document.getElementById('vEmail').value.trim();
  const city = document.getElementById('vCity').value.trim();
  if (!name || !phone || !email || !city) {
    window.showToast('Please fill all required fields (*)', 'error');
    return;
  }
  
  const submitBtn = document.getElementById('volSubmitBtn');
  const origText = submitBtn.innerHTML;
  submitBtn.innerHTML = '⏳ Joining...';
  submitBtn.disabled = true;

  try {
    const res = await fetch(`${API_URL}/volunteer/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, email, city })
    });
    
    if (res.ok) {
      const data = await res.json();
      document.getElementById('volId').textContent = data.user.id;
      localStorage.setItem('vol_id', data.user.id);
      localStorage.removeItem('vol_form_data'); // Clear on success
      document.getElementById('joinFormCard').classList.add('hidden');
      document.getElementById('volSuccess').classList.remove('hidden');
      document.getElementById('volSuccess').scrollIntoView({ behavior: 'smooth', block: 'center' });
      volState.isRegistered = true;
    } else {
      window.showToast('Registration failed. Try again.', 'error');
    }
  } catch(err) {
    console.error(err);
    window.showToast('Server error during registration.', 'error');
  } finally {
    submitBtn.innerHTML = origText;
    submitBtn.disabled = false;
  }
});

// Reveal animations
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0)';
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.vol-how-card, .perk-card').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(24px)';
  el.style.transition = 'opacity .5s ease, transform .5s ease';
});

// ==========================================
// VOLUNTEER DASHBOARD & REWARDS SYSTEM
// ==========================================

const BASE_FARE = 20;
const PER_KM_RATE = 5;

async function initDashboard() {
  await fetchVolunteerState();
  updateDashboardStats();
  await renderTasks();
  renderActiveTask();
  await renderHistory();
  await renderLeaderboard();
  setupTabs();
}

function setupTabs() {
  document.querySelectorAll('.dash-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
      
      tab.classList.add('active');
      document.getElementById(`tab-${target}`).classList.remove('hidden');
    });
  });
}

async function fetchVolunteerState() {
  try {
    const res = await fetch(`${API_URL}/volunteer`);
    if(res.ok) {
      const data = await res.json();
      volState.wallet = data.wallet;
      volState.points = data.points;
      volState.deliveries = data.deliveries;
      volState.activeTask = data.activeTask;
      volState.isRegistered = data.isRegistered;
      volState.history = data.history || [];
    }
  } catch (err) {
    console.error("Failed to fetch volunteer state", err);
  }
}

function getLevel(pts) {
  if (pts > 1000) return 'Hero';
  if (pts > 500) return 'Pro';
  if (pts > 100) return 'Active';
  return 'Beginner';
}

function updateDashboardStats() {
  document.getElementById('walletBalance').innerText = '₹' + volState.wallet;
  document.getElementById('totalPoints').innerText = volState.points;
  document.getElementById('totalDeliveries').innerText = volState.deliveries;
  
  const level = getLevel(volState.points);
  document.getElementById('dashLevelBadge').innerHTML = `🏅 Level: ${level}`;
  
  if(typeof renderLeaderboard === 'function') renderLeaderboard();
}

async function renderTasks() {
  const container = document.getElementById('availableTasks');
  if (volState.activeTask) {
    container.innerHTML = '<div class="empty-state">You have an active mission! Complete it before accepting new ones.</div>';
    return;
  }

  try {
    const res = await fetch(`${API_URL}/tasks`);
    const tasks = await res.json();
    
    if(tasks.length === 0) {
      container.innerHTML = '<div class="empty-state">No missions available right now.</div>';
      return;
    }

    container.innerHTML = tasks.map(t => {
      return `
        <div class="task-card">
          <div class="task-info">
            <div class="task-type">${t.type}</div>
            <div class="task-locs">
              <div class="task-loc"><span class="task-loc-icon">🏪</span> ${t.pickup}</div>
              <div class="task-loc"><span class="task-loc-icon">📍</span> ${t.drop}</div>
            </div>
            <div class="task-meta">
              <span>📏 ${t.distance} km</span>
              <span>⏱️ ${t.time}</span>
            </div>
          </div>
          <div class="task-reward">
            <div class="reward-amt">₹${t.reward}</div>
            <div class="reward-pts">⭐ ${t.points} pts</div>
            <button class="btn btn-sm btn-primary" onclick="acceptTask('${t.id}')">Accept Task</button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = '<div class="empty-state" style="color:var(--red)">Failed to load tasks from server.</div>';
  }
}

// Task Rendering consolidated above as async function renderTasks()


window.acceptTask = async function(id) {
  try {
    const res = await fetch(`${API_URL}/tasks/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: id })
    });
    
    if(res.ok) {
      const data = await res.json();
      volState.activeTask = data.task;
      updateDashboardStats();
      await fetchVolunteerState();
      updateDashboardStats();
      renderTasks();
      renderActiveTask();
      window.showToast('Task Accepted Successfully!', 'success');
    } else {
      window.showToast('Task could not be accepted.', 'error');
    }
  } catch (err) {
    console.error(err);
    window.showToast('Server error', 'error');
  }
};

window.updateStatus = async function(newStatus) {
  if (!volState.activeTask) return;
  
  // Find the file input
  const inputId = newStatus === 'Picked' ? 'pickupPreview' : 'deliveryPreview';
  const fileInput = document.querySelector(`input[onchange*="${inputId}"]`);
  const file = fileInput?.files[0];

  try {
    let imageUrl = null;
    if (file) {
      const formData = new FormData();
      formData.append('proofImage', file);
      const uploadRes = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        body: formData
      });
      if (uploadRes.ok) {
        const uploadData = await uploadRes.json();
        imageUrl = uploadData.url;
      }
    }

    const res = await fetch(`${API_URL}/tasks/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus, proofUrl: imageUrl })
    });
    
    if (res.ok) {
      const data = await res.json();
      if (data.volunteer) {
        volState.wallet = data.volunteer.wallet;
        volState.points = data.volunteer.points;
        volState.deliveries = data.volunteer.deliveries;
        volState.activeTask = data.volunteer.activeTask; 
      } else if (data.task) {
        volState.activeTask = data.task;
      }
      
      if (newStatus === 'Delivered') {
        triggerConfetti();
        window.showToast(`🎉 Mission Accomplished! You earned ₹${data.earnedReward} and ${data.earnedPoints} Impact Points.`, 'success');
      }
      
      updateDashboardStats();
      await renderTasks();
      renderActiveTask();
    }
  } catch (err) {
    console.error(err);
    window.showToast('Failed to update status', 'error');
  }
};

function renderActiveTask() {
  const container = document.getElementById('activeTaskCard');
  const t = volState.activeTask;
  
  if (!t) {
    container.innerHTML = '<div class="empty-state">No active mission. Accept a task to begin your rescue!</div>';
    return;
  }
  
  const statusLevels = ['Accepted', 'Picked', 'Delivered'];
  const curIdx = statusLevels.indexOf(t.status);
  
  container.innerHTML = `
    <div class="active-task-header">
      <div>
        <h4 style="margin-bottom:4px; font-weight:700;">Mission ${t.id}</h4>
        <div style="font-size:0.85rem;color:var(--muted)">Reward: <strong style="color:var(--green)">₹${(BASE_FARE + t.distance * PER_KM_RATE) + (t.distance > 5 ? 15 : 0)}</strong></div>
      </div>
      <div class="active-task-status">${t.status}</div>
    </div>
    
    <div class="active-timeline">
      <div class="timeline-step ${curIdx >= 0 ? 'completed' : ''}">
        <h4>Task Accepted</h4>
        <p>Head to the pickup location: <strong style="color:var(--text)">${t.pickup}</strong></p>
      </div>
      <div class="timeline-step ${curIdx >= 1 ? 'completed' : ''}">
        <h4>Order Picked Up</h4>
        <p>Collect the surplus food</p>
        ${curIdx === 0 ? `
          <div class="proof-section">
            <h4>Proof of Pickup</h4>
            <div class="proof-upload">
              <label class="file-upload-btn">
                <span>📷 Upload Pickup Photo</span>
                <input type="file" accept="image/*" onchange="previewImage(this, 'pickupPreview')"/>
              </label>
              <img id="pickupPreview" class="uploaded-preview"/>
            </div>
          </div>
          <div class="active-actions">
            <button class="btn btn-primary" onclick="updateStatus('Picked')" style="width:100%;justify-content:center">Mark as Picked Up</button>
          </div>
        ` : ''}
      </div>
      <div class="timeline-step ${curIdx >= 2 ? 'completed' : ''}">
        <h4>Delivered</h4>
        <p>Drop at: <strong style="color:var(--text)">${t.drop}</strong></p>
        ${curIdx === 1 ? `
          <div class="proof-section">
            <h4>Proof of Delivery</h4>
            <div class="proof-upload">
              <label class="file-upload-btn">
                <span>📷 Upload Delivery Photo</span>
                <input type="file" accept="image/*" onchange="previewImage(this, 'deliveryPreview')"/>
              </label>
              <img id="deliveryPreview" class="uploaded-preview"/>
            </div>
          </div>
          <div class="active-actions">
            <button class="btn btn-primary" onclick="updateStatus('Delivered')" style="width:100%;justify-content:center">Complete Delivery</button>
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

window.previewImage = function(input, imgId) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = document.getElementById(imgId);
      img.src = e.target.result;
      img.style.display = 'block';
    }
    reader.readAsDataURL(input.files[0]);
  }
}

function triggerConfetti() {
  for(let i=0; i<40; i++) {
    let conf = document.createElement('div');
    conf.className = 'confetti';
    conf.style.left = Math.random() * 100 + 'vw';
    conf.style.animationDuration = (Math.random() * 3 + 2) + 's';
    conf.style.backgroundColor = ['#fbbf24', '#10b981', '#3b82f6', '#ef4444'][Math.floor(Math.random()*4)];
    document.body.appendChild(conf);
    setTimeout(() => conf.remove(), 5000);
  }
}

// Navigation to Dashboard
document.getElementById('goToDashboardBtn')?.addEventListener('click', (e) => {
  e.preventDefault();
  document.querySelector('.vol-hero').style.display = 'none';
  document.querySelector('.join-section').style.display = 'none';
  document.querySelector('.perks-section').style.display = 'none';
  document.getElementById('volunteerDashboard').classList.remove('hidden');
  initDashboard();
  document.getElementById('volunteerDashboard').scrollIntoView({ behavior: 'smooth' });
});

document.getElementById('withdrawBtn')?.addEventListener('click', async () => {
  if (volState.wallet <= 0) {
    window.showToast('Your wallet balance is zero.', 'error');
    return;
  }
  
  try {
    const res = await fetch(`${API_URL}/volunteer/withdraw`, {
      method: 'POST'
    });
    
    if (res.ok) {
      const data = await res.json();
      window.showToast(data.message + ' It will be transferred within 24 hours.', 'success');
      volState.wallet = data.volunteer.wallet;
      updateDashboardStats();
    } else {
      const data = await res.json();
      window.showToast(data.error || 'Withdrawal failed', 'error');
    }
  } catch (err) {
    console.error(err);
    window.showToast('Server error during withdrawal', 'error');
  }
});

// Auto-load dashboard if user already has data
(async function checkInitialState() {
  await fetchVolunteerState();
  if (volState.isRegistered || volState.deliveries > 0 || volState.activeTask) {
    document.querySelector('.vol-hero').style.display = 'none';
    document.querySelector('.join-section').style.display = 'none';
    document.querySelector('.perks-section').style.display = 'none';
    document.getElementById('volunteerDashboard').classList.remove('hidden');
    initDashboard();
  }
})();

  // Leaderboard Logic
    }
  }

  async function renderHistory() {
    const container = document.getElementById('historyList');
    if(!container) return;
    
    if(volState.history.length === 0) {
      container.innerHTML = '<div class="empty-state">No completed missions yet. Start your first rescue today!</div>';
      return;
    }

    container.innerHTML = volState.history.map(h => `
      <div class="history-card">
        <div class="history-date">${new Date(h.completedAt).toLocaleDateString()}</div>
        <div class="history-main">
          <div class="history-info">
            <h4 style="margin-bottom:4px;">${h.pickup} → ${h.drop}</h4>
            <div style="font-size:0.85rem; color:var(--muted)">Distance: ${h.distance} km | Time: ${h.time}</div>
          </div>
          <div class="history-rewards">
            <span class="hist-badge reward">+₹${h.earnedReward}</span>
            <span class="hist-badge points">+${h.earnedPoints} pts</span>
          </div>
        </div>
      </div>
    `).join('');
  }

  async function renderLeaderboard() {
    const container = document.getElementById('leaderboardList');
    if(!container) return;
    
    try {
      const res = await fetch(`${API_URL}/leaderboard`);
      if(res.ok) {
        const allUsers = await res.json();
        container.innerHTML = allUsers.map((u, i) => {
          let medal = '';
          if(i === 0) medal = '🥇';
          else if(i === 1) medal = '🥈';
          else if(i === 2) medal = '🥉';
          else medal = `#${i+1}`;
          
          const isYou = u.id === volState.id || (u.name === volState.name && u.deliveries === volState.deliveries);
          return `
            <div class="leaderboard-item" style="${isYou ? 'background:rgba(251,191,36,0.1); border-radius:8px;' : ''}">
              <div class="lb-rank">${medal}</div>
              <div class="lb-info">
                <div class="lb-name">${u.name} ${isYou ? '<span class="you-badge">(You)</span>' : ''}</div>
                <div class="lb-level">Level: ${getLevel(u.points)}</div>
              </div>
              <div class="lb-stats">
                <div class="lb-pts">${u.points} pts</div>
                <div class="lb-dels">${u.deliveries} deliveries</div>
              </div>
            </div>
          `;
        }).join('');
      }
    } catch (err) {
      console.error("Failed to load leaderboard");
    }
  }

}); // End DOMContentLoaded
