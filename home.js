// home.js - Specific logic for the landing page

document.addEventListener('DOMContentLoaded', () => {
  const API_URL = window.API_URL || '/api';

  window.homeInfoData = {
    'step1': {
      icon: '📸',
      title: 'Post in 10 Seconds',
      content: 'Our streamlined form allows you to snap a photo and list surplus food in seconds. We automatically capture your GPS location and notify nearby NGOs immediately. No complex paperwork, just a simple bridge from waste to worth.'
    },
    'step2': {
      icon: '🔔',
      title: 'Instant Alerts',
      content: 'Once posted, our algorithm identifies the nearest 50+ verified NGOs and shelters. They receive a push notification instantly. The first one to claim the listing gets the details, ensuring food is rescued while it\'s still fresh.'
    },
    'step3': {
      icon: '🛵',
      title: 'Smart Logistics',
      content: 'We offer three ways to complete a rescue: Donor delivery, NGO pickup, or our Volunteer Rider Network. Our riders are tracked in real-time, ensuring that 98% of all listed food reaches a stomach within 45 minutes.'
    },
    'ic1': {
      icon: '🍽️',
      title: 'Meals Saved',
      content: 'This represents the total number of individual servings rescued from potential waste. Every meal saved is a step toward our goal of Zero Hunger. This data is updated live from our donation database.'
    },
    'ic2': {
      icon: '🏢',
      title: 'Verified NGOs',
      content: 'We partner with registered NGOs, community kitchens, and homeless shelters. Each partner undergoes a verification process to ensure food safety and transparent distribution to the most vulnerable populations.'
    },
    'ic3': {
      icon: '🌍',
      title: 'Cities Live',
      content: 'FoodBridge is expanding rapidly. We are currently operational in major metros and tier-2 cities across India, with plans to reach 500 cities by the end of the year.'
    },
    'ic4': {
      icon: '⏱️',
      title: '12 Minute Claim Avg.',
      content: 'Due to our high-density network of NGOs, most food listings are claimed within 12 minutes of being posted. This speed is critical for maintaining the safety and quality of cooked meals.'
    },
    'ic5': {
      icon: '💚',
      title: 'Volunteers',
      content: 'Our "Bridges" are everyday people—students, professionals, and retirees—who use their own vehicles to transport food. They are the backbone of our zero-cost logistics model.'
    },
    'ic6': {
      icon: '♻️',
      title: 'CO₂ Prevented',
      content: 'Food waste in landfills is a major source of methane. By rescuing food, we prevent carbon emissions. This metric calculates the environmental impact of every kilogram diverted from waste.'
    }
  };

  async function fetchHomeData() {
    try {
      const res = await fetch(`${API_URL}/stats`);
      if (res.ok) {
        const data = await res.json();
        const mapping = {
          'ic1-num': data.mealsRescued,
          'ic2-num': data.ngosActive,
          'ic3-num': 320, // Static cities for now
          'ic5-num': data.volunteers,
          'ic6-num': Math.floor(data.impactCO2)
        };

        Object.keys(mapping).forEach(id => {
          const el = document.getElementById(id);
          if (el) el.dataset.target = mapping[id];
        });
        
        // Update hero badge
        const badge = document.querySelector('.hero-badge');
        if (badge) badge.innerHTML = `<span class="pulse-dot"></span> ${data.mealsRescued.toLocaleString()} meals rescued today`;
      }
    } catch (err) {
      console.error("Home stats fetch failed", err);
    }
  }

  async function fetchTickerData() {
    try {
      const res = await fetch(`${API_URL}/donations`);
      if (res.ok) {
        const data = await res.json();
        const ticker = document.getElementById('liveTicker');
        if (!ticker) return;
        
        const recent = data.slice(0, 8);
        ticker.innerHTML = recent.map(f => `
          <div class="ticker-card">
            <div class="ticker-food">${f.emoji} ${f.name}</div>
            <div class="ticker-meta">${f.qty} portions • ${f.area || f.city}</div>
            <div class="ticker-status ${f.status === 'available' ? 'status-available' : 'status-claimed'}">
              ${f.status === 'available' ? 'Available' : 'Claimed'}
            </div>
          </div>
        `).join('');
      }
    } catch (err) {
      console.error("Ticker fetch failed", err);
    }
  }

  fetchHomeData();
  fetchTickerData();
  setInterval(fetchTickerData, 60000);
});
