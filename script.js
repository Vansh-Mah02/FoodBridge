/* ============================================================
   FoodBridge — script.js
   Complete frontend logic: LocalStorage, Map, Forms, Dashboard,
   Tracker, Charts, Notifications, QR, Carbon, Export, etc.
   ============================================================ */

'use strict';

/* ─── STATE ────────────────────────────────────────────── */
const State = {
  donations:  JSON.parse(localStorage.getItem('fb_donations')  || '[]'),
  ngos:       JSON.parse(localStorage.getItem('fb_ngos')       || '[]'),
  volunteers: JSON.parse(localStorage.getItem('fb_volunteers') || '[]'),
  pickups:    JSON.parse(localStorage.getItem('fb_pickups')    || '[]'),
  theme:      localStorage.getItem('fb_theme') || 'light',
  page:       1,
  perPage:    6,
  search:     '',
  filterCat:  '',
  filterType: '',
  sortBy:     'newest',
  mapMarkers: [],
  leafletMap: null,
  activePickupId: null,
  countersDone: false,
  impactCountersDone: false,
};

/* ─── SAVE HELPERS ──────────────────────────────────────── */
const save = (key, data) => localStorage.setItem(`fb_${key}`, JSON.stringify(data));

/* ─── SEED DATA ─────────────────────────────────────────── */
function seedData() {
  if (State.donations.length === 0) {
    const now = Date.now();
    const seeds = [
      { id: uid(), orgName: 'Hotel Grand Meridian', orgType: 'Hotel', foodType: 'Dal, Rice, Paneer Curry', foodCategory: 'Veg', quantity: 25, meals: 80, address: 'Connaught Place, New Delhi', lat: 28.6315, lng: 77.2167, availableUntil: new Date(now + 3*3600000).toISOString(), contact: '9876543210', instructions: 'Contact kitchen manager', image: '', status: 'available', timestamp: now - 3600000, pickupStatus: null },
      { id: uid(), orgName: 'Spice Garden Restaurant', orgType: 'Restaurant', foodType: 'Biryani, Salad', foodCategory: 'Non-Veg', quantity: 15, meals: 45, address: 'Bandra West, Mumbai', lat: 19.0596, lng: 72.8295, availableUntil: new Date(now + 2*3600000).toISOString(), contact: '9123456780', instructions: '', image: '', status: 'available', timestamp: now - 7200000, pickupStatus: null },
      { id: uid(), orgName: 'Tech Summit 2025', orgType: 'Event Organizer', foodType: 'Sandwiches, Pastries, Juice', foodCategory: 'Bakery', quantity: 40, meals: 120, address: 'Whitefield, Bangalore', lat: 12.9698, lng: 77.7500, availableUntil: new Date(now + 1.5*3600000).toISOString(), contact: '9988776655', instructions: 'Boxed, ready to carry', image: '', status: 'available', timestamp: now - 1800000, pickupStatus: null },
      { id: uid(), orgName: 'Laxmi Caterers', orgType: 'Caterer', foodType: 'Khichdi, Raita, Roti', foodCategory: 'Veg', quantity: 30, meals: 90, address: 'Sector 62, Noida', lat: 28.6273, lng: 77.3740, availableUntil: new Date(now + 4*3600000).toISOString(), contact: '8765432109', instructions: 'Bring containers', image: '', status: 'available', timestamp: now - 900000, pickupStatus: null },
      { id: uid(), orgName: 'The Sharma Family', orgType: 'Household', foodType: 'Poha, Chai', foodCategory: 'Veg', quantity: 5, meals: 20, address: 'Vasant Kunj, Delhi', lat: 28.5205, lng: 77.1573, availableUntil: new Date(now + 1*3600000).toISOString(), contact: '9001122334', instructions: '', image: '', status: 'available', timestamp: now - 600000, pickupStatus: null },
      { id: uid(), orgName: 'City Bakehouse', orgType: 'Restaurant', foodType: 'Bread Loaves, Muffins', foodCategory: 'Bakery', quantity: 20, meals: 40, address: 'Koramangala, Bangalore', lat: 12.9352, lng: 77.6245, availableUntil: new Date(now + 6*3600000).toISOString(), contact: '9555444333', instructions: 'Double-bagged', image: '', status: 'available', timestamp: now - 300000, pickupStatus: null },
    ];
    State.donations = seeds;
    save('donations', seeds);
  }
  if (State.ngos.length === 0) {
    const ngoSeeds = [
      { id: uid(), ngoName: 'Annapurna Foundation', regNo: 'NGO/2019/DL/001', contact: 'Ananya Sharma', email: 'ananya@annapurna.org', phone: '9871234560', area: 15, cities: 'Delhi, Noida, Gurgaon', desc: 'Feeding the underprivileged since 2010.', lat: 28.6448, lng: 77.2167, timestamp: Date.now() },
      { id: uid(), ngoName: 'Roti Ghar', regNo: 'NGO/2020/MH/005', contact: 'Meera Pillai', email: 'meera@rotighar.org', phone: '9012345678', area: 10, cities: 'Mumbai, Thane', desc: 'Community kitchen and distribution.', lat: 19.0760, lng: 72.8777, timestamp: Date.now() },
      { id: uid(), ngoName: 'Feed Bangalore', regNo: 'NGO/2021/KA/012', contact: 'Kiran Rao', email: 'kiran@feedblr.org', phone: '9900887766', area: 20, cities: 'Bangalore', desc: 'Tech-enabled food distribution network.', lat: 12.9716, lng: 77.5946, timestamp: Date.now() },
    ];
    State.ngos = ngoSeeds;
    save('ngos', ngoSeeds);
  }
}

/* ─── UNIQUE ID ─────────────────────────────────────────── */
function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ─── TOAST ─────────────────────────────────────────────── */
function toast(title, msg = '', type = 'success') {
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <div class="toast-body"><strong>${title}</strong>${msg ? `<p>${msg}</p>` : ''}</div>`;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => {
    el.classList.add('removing');
    setTimeout(() => el.remove(), 400);
  }, 4000);
}

/* ─── THEME ─────────────────────────────────────────────── */
function initTheme() {
  document.body.setAttribute('data-theme', State.theme);
  updateThemeIcon();
}
function toggleTheme() {
  State.theme = State.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem('fb_theme', State.theme);
  document.body.setAttribute('data-theme', State.theme);
  updateThemeIcon();
}
function updateThemeIcon() {
  const icon = document.querySelector('#themeToggle i');
  if (icon) icon.className = State.theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

/* ─── NAVBAR ─────────────────────────────────────────────── */
function initNavbar() {
  const nav = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
  });
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('.nav-link').forEach(l => {
    l.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    });
  });
}

/* ─── SMOOTH SCROLL ─────────────────────────────────────── */
function scrollToSection(id) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ─── LOADER ─────────────────────────────────────────────── */
function hideLoader() {
  setTimeout(() => {
    document.getElementById('loader').classList.add('hidden');
  }, 2200);
}

/* ─── ANIMATED COUNTERS ─────────────────────────────────── */
function animateCounter(el, target, suffix = '', duration = 2000) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) { start = target; clearInterval(timer); }
    el.textContent = Math.floor(start).toLocaleString() + suffix;
  }, 16);
}

function initStatsStrip() {
  const cards = document.querySelectorAll('.stat-card');
  cards.forEach(card => {
    const target = parseInt(card.dataset.target);
    const suffix = card.dataset.suffix || '';
    const label  = card.dataset.label;
    const icon   = card.dataset.icon;
    card.innerHTML = `
      <span class="stat-card-icon">${icon}</span>
      <span class="stat-card-number" data-val="0">0</span>
      <span class="stat-card-label">${label}</span>`;
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting && !State.countersDone) {
        State.countersDone = true;
        cards.forEach(card => {
          const el = card.querySelector('.stat-card-number');
          animateCounter(el, parseInt(card.dataset.target), card.dataset.suffix);
        });
        // Hero mini stats
        animateCounter(document.getElementById('heroMeals'), 248750, '+');
        animateCounter(document.getElementById('heroNGOs'),  182, '+');
        animateCounter(document.getElementById('heroDonors'),3240, '+');
      }
    });
  }, { threshold: 0.3 });
  const strip = document.querySelector('.impact-strip');
  if (strip) observer.observe(strip);
}

function initImpactCounters() {
  const items = document.querySelectorAll('.impact-item [data-counter]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting && !State.impactCountersDone) {
        State.impactCountersDone = true;
        items.forEach(el => {
          animateCounter(el, parseInt(el.dataset.counter), '');
        });
      }
    });
  }, { threshold: 0.3 });
  const section = document.querySelector('.impact-section');
  if (section) observer.observe(section);
}

/* ─── LEAFLET MAP ───────────────────────────────────────── */
function initMap() {
  const mapEl = document.getElementById('map');
  if (!mapEl || !window.L) return;

  const map = L.map('map').setView([22.5, 79.0], 5);
  State.leafletMap = map;

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map);

  function makeIcon(color, emoji) {
    return L.divIcon({
      html: `<div style="background:${color};width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.1rem;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.25)">${emoji}</div>`,
      className: '', iconSize: [36, 36], iconAnchor: [18, 18], popupAnchor: [0, -20]
    });
  }

  function addMarkers(filter) {
    State.mapMarkers.forEach(m => map.removeLayer(m));
    State.mapMarkers = [];

    if (filter === 'all' || filter === 'donor') {
      State.donations.filter(d => d.lat && d.lng && d.status === 'available').forEach(d => {
        const m = L.marker([d.lat, d.lng], { icon: makeIcon('#e53935','🍱') })
          .addTo(map)
          .bindPopup(`<strong>${d.orgName}</strong><br/>${d.foodType}<br/>
            <span style="color:#2e7d32;font-weight:600">${d.meals} meals</span><br/>
            📍 ${d.address}<br/>⏰ Until ${new Date(d.availableUntil).toLocaleTimeString()}`);
        State.mapMarkers.push(m);
      });
    }
    if (filter === 'all' || filter === 'ngo') {
      State.ngos.forEach(n => {
        if (!n.lat || !n.lng) return;
        const m = L.marker([n.lat, n.lng], { icon: makeIcon('#2e7d32','🏛️') })
          .addTo(map)
          .bindPopup(`<strong>${n.ngoName}</strong><br/>
            👤 ${n.contact}<br/>📞 ${n.phone}<br/>🏙️ ${n.cities}`);
        State.mapMarkers.push(m);
      });
    }
    if (filter === 'all' || filter === 'volunteer') {
      const volCoords = [[28.55, 77.18],[19.03, 72.88],[12.94, 77.61]];
      State.volunteers.slice(0, 3).forEach((v, i) => {
        const c = volCoords[i % volCoords.length];
        const m = L.marker(c, { icon: makeIcon('#FFC107','🚴') })
          .addTo(map)
          .bindPopup(`<strong>${v.name}</strong><br/>🚗 ${v.vehicle}<br/>📞 ${v.phone}`);
        State.mapMarkers.push(m);
      });
    }
  }

  addMarkers('all');

  document.querySelectorAll('.map-filter-btn[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.map-filter-btn[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      addMarkers(btn.dataset.filter);
    });
  });

  document.getElementById('locateMe')?.addEventListener('click', () => {
    navigator.geolocation?.getCurrentPosition(pos => {
      map.setView([pos.coords.latitude, pos.coords.longitude], 13);
      L.marker([pos.coords.latitude, pos.coords.longitude], {
        icon: makeIcon('#3f51b5','📍')
      }).addTo(map).bindPopup('You are here!').openPopup();
      toast('Location Found', 'Map centered to your location.', 'info');
    }, () => toast('Location Error', 'Unable to access location.', 'error'));
  });

  // Expose for re-use
  window._foodbridgeAddMarkers = addMarkers;
}

/* ─── DONATION FORM ─────────────────────────────────────── */
function initDonationForm() {
  const form = document.getElementById('donationForm');
  const imageInput = document.getElementById('foodImage');
  const preview    = document.getElementById('imagePreview');
  const placeholder= document.getElementById('uploadPlaceholder');

  // Set min datetime
  const avail = document.getElementById('availableUntil');
  if (avail) avail.min = new Date().toISOString().slice(0, 16);

  imageInput?.addEventListener('change', () => {
    const file = imageInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      preview.src = e.target.result;
      preview.classList.add('visible');
      placeholder.style.display = 'none';
    };
    reader.readAsDataURL(file);
  });

  form?.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateDonationForm()) return;

    const donation = {
      id: uid(),
      orgName:        document.getElementById('orgName').value.trim(),
      orgType:        document.getElementById('orgType').value,
      foodType:       document.getElementById('foodType').value.trim(),
      foodCategory:   document.getElementById('foodCategory').value,
      quantity:       parseFloat(document.getElementById('quantity').value),
      meals:          parseInt(document.getElementById('meals').value),
      address:        document.getElementById('address').value.trim(),
      lat:            parseFloat(document.getElementById('lat').value) || null,
      lng:            parseFloat(document.getElementById('lng').value) || null,
      availableUntil: document.getElementById('availableUntil').value,
      contact:        document.getElementById('contact').value.trim(),
      instructions:   document.getElementById('instructions').value.trim(),
      image:          preview.src && preview.classList.contains('visible') ? preview.src : '',
      status:         'available',
      timestamp:      Date.now(),
      pickupStatus:   null,
    };

    State.donations.unshift(donation);
    save('donations', State.donations);

    // Add map marker
    if (donation.lat && donation.lng && State.leafletMap) {
      window._foodbridgeAddMarkers?.('all');
    }

    renderListings();
    updateDashboard();
    form.reset();
    preview.classList.remove('visible');
    placeholder.style.display = '';
    toast('Donation Listed! 🎉', `${donation.meals} meals posted. Nearby NGOs notified.`, 'success');
    scrollToSection('listings');
  });
}

function validateDonationForm() {
  const fields = [
    { id: 'orgName',        msg: 'Organization name is required.' },
    { id: 'orgType',        msg: 'Please select an organization type.' },
    { id: 'foodType',       msg: 'Food type is required.' },
    { id: 'foodCategory',   msg: 'Please select a food category.' },
    { id: 'quantity',       msg: 'Please enter quantity.' },
    { id: 'meals',          msg: 'Estimated meals required.' },
    { id: 'address',        msg: 'Pickup address is required.' },
    { id: 'availableUntil', msg: 'Please set availability time.' },
    { id: 'contact',        msg: 'Contact number required.', pattern: /^\d{10}$/, patternMsg: 'Enter a valid 10-digit number.' },
  ];
  let valid = true;
  fields.forEach(f => {
    const el  = document.getElementById(f.id);
    const err = el?.nextElementSibling;
    const val = el?.value.trim();
    if (!val) {
      markError(el, err, f.msg); valid = false;
    } else if (f.pattern && !f.pattern.test(val)) {
      markError(el, err, f.patternMsg); valid = false;
    } else {
      clearError(el, err);
    }
  });
  return valid;
}

function markError(el, errEl, msg) {
  el?.classList.add('error');
  if (errEl) errEl.textContent = msg;
}
function clearError(el, errEl) {
  el?.classList.remove('error');
  if (errEl) errEl.textContent = '';
}
function resetDonationForm() {
  document.getElementById('donationForm')?.reset();
  document.getElementById('imagePreview')?.classList.remove('visible');
  const ph = document.getElementById('uploadPlaceholder');
  if (ph) ph.style.display = '';
  document.querySelectorAll('#donationForm .err-msg').forEach(e => e.textContent = '');
  document.querySelectorAll('#donationForm input, #donationForm select, #donationForm textarea').forEach(el => el.classList.remove('error'));
}

/* ─── NGO FORM ──────────────────────────────────────────── */
function initNGOForm() {
  document.getElementById('ngoForm')?.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateForm('ngoForm', ['ngoName','ngoReg','ngoContact','ngoEmail','ngoPhone','ngoArea','ngoCities','ngoDesc'])) return;

    const ngo = {
      id:      uid(),
      ngoName: document.getElementById('ngoName').value.trim(),
      regNo:   document.getElementById('ngoReg').value.trim(),
      contact: document.getElementById('ngoContact').value.trim(),
      email:   document.getElementById('ngoEmail').value.trim(),
      phone:   document.getElementById('ngoPhone').value.trim(),
      area:    document.getElementById('ngoArea').value,
      cities:  document.getElementById('ngoCities').value.trim(),
      desc:    document.getElementById('ngoDesc').value.trim(),
      lat:     null, lng: null, timestamp: Date.now(),
    };
    State.ngos.push(ngo);
    save('ngos', State.ngos);
    document.getElementById('ngoForm').reset();
    toast('NGO Registered! 🏛️', `${ngo.ngoName} is now active on FoodBridge.`, 'success');
    updateDashboard();
  });
}

/* ─── VOLUNTEER FORM ────────────────────────────────────── */
function initVolunteerForm() {
  document.getElementById('volunteerForm')?.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateForm('volunteerForm', ['volName','volEmail','volPhone','volVehicle'])) return;
    const checked = [...document.querySelectorAll('input[name="availability"]:checked')].map(c => c.value);
    if (checked.length === 0) { toast('Select Availability', 'Please choose at least one availability slot.', 'warning'); return; }

    const vol = {
      id: uid(),
      name:      document.getElementById('volName').value.trim(),
      email:     document.getElementById('volEmail').value.trim(),
      phone:     document.getElementById('volPhone').value.trim(),
      vehicle:   document.getElementById('volVehicle').value,
      availability: checked,
      timestamp: Date.now(),
    };
    State.volunteers.push(vol);
    save('volunteers', State.volunteers);
    document.getElementById('volunteerForm').reset();
    toast('Welcome, Volunteer! 🚴', `${vol.name} has joined the delivery network.`, 'success');
    updateDashboard();
  });
}

/* ─── GENERIC FORM VALIDATE ─────────────────────────────── */
function validateForm(formId, fieldIds) {
  let valid = true;
  fieldIds.forEach(id => {
    const el  = document.getElementById(id);
    const err = el?.nextElementSibling;
    if (!el?.value.trim()) {
      markError(el, err, 'This field is required.'); valid = false;
    } else {
      clearError(el, err);
    }
  });
  return valid;
}

/* ─── LISTINGS ──────────────────────────────────────────── */
function getFilteredDonations() {
  let list = [...State.donations].filter(d => d.status === 'available');
  if (State.search) {
    const q = State.search.toLowerCase();
    list = list.filter(d =>
      d.orgName.toLowerCase().includes(q) ||
      d.foodType.toLowerCase().includes(q) ||
      d.address.toLowerCase().includes(q) ||
      d.foodCategory.toLowerCase().includes(q)
    );
  }
  if (State.filterCat)  list = list.filter(d => d.foodCategory === State.filterCat);
  if (State.filterType) list = list.filter(d => d.orgType === State.filterType);

  if (State.sortBy === 'meals')  list.sort((a, b) => b.meals - a.meals);
  if (State.sortBy === 'expiry') list.sort((a, b) => new Date(a.availableUntil) - new Date(b.availableUntil));
  if (State.sortBy === 'newest') list.sort((a, b) => b.timestamp - a.timestamp);
  return list;
}

function timeRemaining(isoStr) {
  const diff = new Date(isoStr) - Date.now();
  if (diff <= 0) return { label: 'Expired', urgent: true };
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h === 0) return { label: `${m}m left`, urgent: m < 30 };
  return { label: `${h}h ${m}m left`, urgent: h < 1 };
}

function randomDistance() {
  return (Math.random() * 8 + 0.5).toFixed(1);
}

function categoryEmoji(cat) {
  const map = { Veg: '🥗', 'Non-Veg': '🍗', Packaged: '📦', Bakery: '🥐', Beverages: '🧃' };
  return map[cat] || '🍽️';
}

function renderListings() {
  const grid      = document.getElementById('listingsGrid');
  const emptyState= document.getElementById('emptyState');
  const pagDiv    = document.getElementById('pagination');
  if (!grid) return;

  const all   = getFilteredDonations();
  const total = all.length;
  const pages = Math.ceil(total / State.perPage);
  State.page  = Math.min(State.page, pages || 1);
  const slice = all.slice((State.page - 1) * State.perPage, State.page * State.perPage);

  if (total === 0) {
    grid.innerHTML = '';
    emptyState.style.display = 'block';
    pagDiv.innerHTML = '';
    return;
  }
  emptyState.style.display = 'none';

  grid.innerHTML = slice.map(d => {
    const { label, urgent } = timeRemaining(d.availableUntil);
    const dist = randomDistance();
    const pickup = State.pickups.find(p => p.donationId === d.id);
    const requested = !!pickup;
    return `
    <div class="listing-card" data-id="${d.id}">
      <div class="listing-img">
        ${d.image
          ? `<img src="${d.image}" alt="${d.foodType}" loading="lazy" />`
          : `<div class="listing-img-placeholder">${categoryEmoji(d.foodCategory)}</div>`
        }
        <span class="listing-category-badge">${d.foodCategory}</span>
        <span class="listing-expiry-badge ${urgent ? 'urgent' : 'ok'}">${label}</span>
      </div>
      <div class="listing-body">
        <div class="listing-title">${d.foodType}</div>
        <div class="listing-meta">
          <span><i class="fas fa-building"></i>${d.orgName}</span>
          <span><i class="fas fa-utensils"></i>${d.meals} meals</span>
          <span><i class="fas fa-weight-hanging"></i>${d.quantity} kg/units</span>
          <span><i class="fas fa-map-marker-alt"></i>${d.address.split(',').slice(-2).join(', ')}</span>
          <span><i class="fas fa-phone"></i>${d.contact}</span>
        </div>
        <span class="listing-distance">📍 ${dist} km away</span>
      </div>
      <div class="listing-actions">
        <button class="listing-btn secondary" onclick="viewOnMap('${d.id}')">
          <i class="fas fa-map"></i> Map
        </button>
        <button class="listing-btn ${requested ? 'requested' : 'primary'}" onclick="${requested ? '' : `requestPickup('${d.id}')`}">
          ${requested ? '✓ Requested' : '<i class="fas fa-truck"></i> Request Pickup'}
        </button>
      </div>
    </div>`;
  }).join('');

  // Pagination
  pagDiv.innerHTML = '';
  for (let i = 1; i <= pages; i++) {
    const btn = document.createElement('button');
    btn.className = `page-btn${i === State.page ? ' active' : ''}`;
    btn.textContent = i;
    btn.addEventListener('click', () => { State.page = i; renderListings(); });
    pagDiv.appendChild(btn);
  }
}

function initListingFilters() {
  document.getElementById('searchInput')?.addEventListener('input', e => {
    State.search = e.target.value;
    State.page = 1;
    renderListings();
  });
  document.getElementById('filterCategory')?.addEventListener('change', e => {
    State.filterCat = e.target.value;
    State.page = 1;
    renderListings();
  });
  document.getElementById('filterType')?.addEventListener('change', e => {
    State.filterType = e.target.value;
    State.page = 1;
    renderListings();
  });
  document.getElementById('sortBy')?.addEventListener('change', e => {
    State.sortBy = e.target.value;
    State.page = 1;
    renderListings();
  });
}

function viewOnMap(id) {
  const d = State.donations.find(d => d.id === id);
  if (!d) return;
  scrollToSection('map');
  if (d.lat && d.lng && State.leafletMap) {
    State.leafletMap.setView([d.lat, d.lng], 14);
    toast('Map Updated', `Showing ${d.orgName} on map.`, 'info');
  } else {
    toast('No Coordinates', 'This listing does not have map coordinates.', 'warning');
  }
}

function requestPickup(id) {
  const d = State.donations.find(d => d.id === id);
  if (!d) return;
  const expiresAt = new Date(d.availableUntil).getTime();
  if (d.status !== 'available' || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    toast('Donation Unavailable', 'This donation has expired or is no longer available.', 'warning');
    return;
  }
  const pickup = {
    id: uid(),
    donationId: id,
    status: 'pending',
    volunteer: State.volunteers.length > 0 ? State.volunteers[0].name : 'Assigning…',
    eta: `${Math.floor(Math.random() * 20 + 8)} mins`,
    timestamp: Date.now(),
    steps: ['pending'],
  };
  State.pickups.push(pickup);
  save('pickups', State.pickups);
  renderListings();
  openPickupModal(pickup.id);
  toast('Pickup Requested! 🚚', `A volunteer will be at ${d.address} soon.`, 'success');
  simulatePickupProgress(pickup.id);
  updateDashboard();
}

/* ─── PICKUP MODAL ──────────────────────────────────────── */
function openPickupModal(pickupId) {
  State.activePickupId = pickupId;
  const pickup  = State.pickups.find(p => p.id === pickupId);
  const donation= pickup ? State.donations.find(d => d.id === pickup.donationId) : null;
  if (!pickup || !donation) return;

  document.getElementById('trackerMeta').textContent = `${donation.orgName} · ${donation.foodType} · ${donation.meals} meals`;
  document.getElementById('tVolunteer').textContent = pickup.volunteer !== 'Assigning…' ? `🚴 ${pickup.volunteer} assigned` : '⏳ Assigning volunteer…';
  document.getElementById('tETA').textContent = `⏱️ ETA: ${pickup.eta}`;
  document.getElementById('tStatus').textContent = `Status: ${pickup.status.charAt(0).toUpperCase() + pickup.status.slice(1)}`;

  updateTimeline(pickup.status);
  generateQR(pickup.id.slice(0, 8).toUpperCase());
  document.getElementById('pickupModal').classList.remove('hidden');
}

function closePickupModal() {
  document.getElementById('pickupModal').classList.add('hidden');
  State.activePickupId = null;
}

function updateTimeline(status) {
  const steps = ['pending', 'accepted', 'transit', 'delivered'];
  const curr  = steps.indexOf(status);
  document.querySelectorAll('.timeline-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i < curr) el.classList.add('done');
    if (i === curr) el.classList.add('active');
  });
}

function simulatePickupProgress(pickupId) {
  const statuses = ['pending', 'accepted', 'transit', 'delivered'];
  let step = 0;
  const messages = ['', 'Volunteer accepted request!', 'Volunteer in transit!', 'Food delivered successfully! 🎉'];

  const interval = setInterval(() => {
    step++;
    if (step >= statuses.length) { clearInterval(interval); return; }

    const pickup = State.pickups.find(p => p.id === pickupId);
    if (!pickup) { clearInterval(interval); return; }
    pickup.status = statuses[step];
    save('pickups', State.pickups);

    if (messages[step]) toast('Delivery Update 🚚', messages[step], step === 3 ? 'success' : 'info');
    if (State.activePickupId === pickupId) {
      updateTimeline(pickup.status);
      document.getElementById('tStatus').textContent = `Status: ${pickup.status.charAt(0).toUpperCase() + pickup.status.slice(1)}`;
      if (step === 1) document.getElementById('tVolunteer').textContent = `🚴 ${pickup.volunteer} is on the way`;
    }
    if (step === 3) {
      const donation = State.donations.find(d => d.id === pickup.donationId);
      if (donation) { donation.status = 'delivered'; save('donations', State.donations); }
      renderListings();
      updateDashboard();
    }
  }, 6000);
}

/* ─── QR CODE GENERATOR ─────────────────────────────────── */
function generateQR(text) {
  const canvas = document.getElementById('qrCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = 120;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, size, size);

  // Simple QR-like visual using text hash
  const cellSize = 8;
  const cells    = 15;
  const offset   = (size - cells * cellSize) / 2;
  ctx.fillStyle = '#1B5E20';

  // Seed random pattern from text
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = ((hash << 5) - hash + text.charCodeAt(i)) | 0;
  const rng = (seed => () => { seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 0xffffffff; })(Math.abs(hash));

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      // Corner markers
      const inCorner =
        (r < 3 && c < 3) || (r < 3 && c > cells - 4) || (r > cells - 4 && c < 3);
      if (inCorner || rng() > 0.5) {
        ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize - 1, cellSize - 1);
      }
    }
  }

  // Text label
  ctx.fillStyle = '#333';
  ctx.font = '9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, size / 2, size - 4);
}

/* ─── CHARTS (Canvas API) ───────────────────────────────── */
function initCharts() {
  drawBarChart('weeklyChart', ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
    [45, 72, 38, 90, 55, 110, 83], '#2E7D32', '#81C784');
  drawBarChart('monthlyChart', ['Jan','Feb','Mar','Apr','May','Jun'],
    [310, 450, 390, 520, 610, 480], '#FFC107', '#ffe082');
}

function drawBarChart(canvasId, labels, data, colorPrimary, colorLight) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx    = canvas.getContext('2d');
  const W = canvas.width  = canvas.offsetWidth  || 380;
  const H = canvas.height = 200;
  const pad = { top: 20, right: 20, bottom: 40, left: 45 };
  const chartW = W - pad.left - pad.right;
  const chartH = H - pad.top - pad.bottom;
  const maxVal = Math.max(...data) * 1.15;
  const barW   = (chartW / labels.length) * 0.55;
  const gap    = chartW / labels.length;

  ctx.clearRect(0, 0, W, H);

  // Grid lines
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--border') || '#e0e0e0';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (chartH / 4) * i;
    ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(pad.left + chartW, y); ctx.stroke();
    ctx.fillStyle = '#9e9e9e'; ctx.font = '11px DM Sans,sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxVal - (maxVal / 4) * i), pad.left - 8, y + 4);
  }

  // Bars
  data.forEach((val, i) => {
    const x    = pad.left + gap * i + (gap - barW) / 2;
    const barH = (val / maxVal) * chartH;
    const y    = pad.top + chartH - barH;

    // Shadow
    ctx.shadowColor = colorPrimary + '55';
    ctx.shadowBlur  = 8;

    const grad = ctx.createLinearGradient(x, y, x, y + barH);
    grad.addColorStop(0, colorPrimary);
    grad.addColorStop(1, colorLight);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, barW, barH, 4) : ctx.rect(x, y, barW, barH);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Label
    ctx.fillStyle = '#9e9e9e'; ctx.font = '10px DM Sans,sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(labels[i], x + barW / 2, H - 10);

    // Value on bar
    ctx.fillStyle = '#fff'; ctx.font = 'bold 9px DM Sans,sans-serif';
    if (barH > 20) ctx.fillText(val, x + barW / 2, y + 14);
  });
}

/* ─── DASHBOARD ─────────────────────────────────────────── */
function updateDashboard() {
  const delivered = State.donations.filter(d => d.status === 'delivered');
  const active    = State.donations.filter(d => d.status === 'available');
  const totalMeals = State.donations.reduce((s, d) => s + (d.meals || 0), 0);
  const score      = Math.floor(totalMeals * 2.5 + State.donations.length * 50);

  setEl('dcDonations', State.donations.length);
  setEl('dcMeals', totalMeals.toLocaleString());
  setEl('dcActive', active.length);
  setEl('dcScore', score.toLocaleString());

  // Badges
  if (State.donations.length >= 1)  document.getElementById('badge1')?.classList.add('earned');
  if (State.donations.length >= 5)  document.getElementById('badge2')?.classList.add('earned');
  if (State.donations.length >= 10) document.getElementById('badge3')?.classList.add('earned');

  // NGO Dashboard
  const activePickups = State.pickups.filter(p => p.status !== 'delivered');
  setEl('ngoRequests',    State.pickups.length);
  setEl('ngoDeliveries',  activePickups.length);
  setEl('ngoMeals',       delivered.reduce((s, d) => s + (d.meals || 0), 0).toLocaleString());
  setEl('ngoCommunities', Math.max(State.ngos.length, 3));

  // Active Deliveries
  const dlList = document.getElementById('deliveryList');
  if (dlList) {
    if (activePickups.length === 0) {
      dlList.innerHTML = '<p style="color:var(--text-muted);font-size:.9rem;padding:1rem 0">No active deliveries.</p>';
    } else {
      dlList.innerHTML = activePickups.slice(0, 5).map(p => {
        const d = State.donations.find(d => d.id === p.donationId);
        return `
        <div class="delivery-item">
          <span class="del-icon">🚚</span>
          <div class="del-info">
            <strong>${d?.orgName || 'Unknown'}</strong>
            <span>${d?.foodType || ''} · ${d?.meals || 0} meals</span>
          </div>
          <span class="del-status ${p.status}">${p.status}</span>
        </div>`;
      }).join('');
    }
  }

  renderLeaderboard();
}

function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function renderLeaderboard() {
  const items = document.getElementById('leaderboardItems');
  if (!items) return;
  const donors = {};
  State.donations.forEach(d => {
    if (!donors[d.orgName]) donors[d.orgName] = { meals: 0, count: 0, type: d.orgType };
    donors[d.orgName].meals += d.meals;
    donors[d.orgName].count++;
  });
  const sorted = Object.entries(donors).sort((a, b) => b[1].meals - a[1].meals).slice(0, 5);
  const ranks  = ['🥇', '🥈', '🥉', '4', '5'];
  const rclass = ['gold', 'silver', 'bronze', '', ''];

  items.innerHTML = sorted.map(([name, stats], i) => `
    <div class="lb-item">
      <div class="lb-rank ${rclass[i]}">${ranks[i]}</div>
      <div class="lb-avatar">${name.charAt(0).toUpperCase()}</div>
      <div class="lb-info"><strong>${name}</strong><span>${stats.type} · ${stats.count} donations</span></div>
      <div class="lb-score">${stats.meals.toLocaleString()} meals</div>
    </div>`).join('') || '<p style="color:var(--text-muted);padding:1rem 0">No data yet.</p>';
}

function initDashTabs() {
  document.querySelectorAll('.dash-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.dash-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.dash-panel').forEach(p => p.classList.add('hidden'));
      tab.classList.add('active');
      const panel = document.getElementById(`${tab.dataset.tab}Panel`);
      if (panel) panel.classList.remove('hidden');
    });
  });
}

/* ─── EXPORT JSON ───────────────────────────────────────── */
function exportData() {
  const payload = {
    exported: new Date().toISOString(),
    donations:  State.donations,
    ngos:       State.ngos,
    volunteers: State.volunteers,
    pickups:    State.pickups,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `foodbridge-export-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Export Complete', 'Data downloaded as JSON.', 'success');
}

/* ─── CERTIFICATE ───────────────────────────────────────── */
function generateCertificate() {
  const totalMeals = State.donations.reduce((s, d) => s + (d.meals || 0), 0);
  if (totalMeals === 0) { toast('No Donations', 'Make a donation first to generate a certificate.', 'warning'); return; }

  const canvas = document.createElement('canvas');
  canvas.width  = 800;
  canvas.height = 560;
  const ctx     = canvas.getContext('2d');

  // Background
  const bg = ctx.createLinearGradient(0, 0, 800, 560);
  bg.addColorStop(0, '#1B5E20');
  bg.addColorStop(1, '#2E7D32');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 800, 560);

  // White inner box
  ctx.fillStyle = '#fff';
  ctx.roundRect ? ctx.roundRect(30, 30, 740, 500, 16) : ctx.fillRect(30, 30, 740, 500);
  ctx.fill();

  // Border decoration
  ctx.strokeStyle = '#FFC107';
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 724, 484);

  // Logo
  ctx.fillStyle = '#2E7D32';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌿 FoodBridge', 400, 100);

  ctx.fillStyle = '#666';
  ctx.font = '14px sans-serif';
  ctx.fillText('Certificate of Appreciation', 400, 130);

  // Title
  ctx.fillStyle = '#1B5E20';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('Food Donation Achievement', 400, 210);

  // Body
  ctx.fillStyle = '#333';
  ctx.font = '18px sans-serif';
  ctx.fillText('This certificate recognizes the outstanding contribution of', 400, 270);

  ctx.fillStyle = '#2E7D32';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(State.donations[0]?.orgName || 'Valued Donor', 400, 310);

  ctx.fillStyle = '#333';
  ctx.font = '18px sans-serif';
  ctx.fillText(`for donating ${totalMeals.toLocaleString()} meals to those in need.`, 400, 350);

  // Date
  ctx.fillStyle = '#888';
  ctx.font = '14px sans-serif';
  ctx.fillText(`Issued on: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`, 400, 420);

  // Signature line
  ctx.strokeStyle = '#ccc';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(250, 470); ctx.lineTo(550, 470); ctx.stroke();
  ctx.fillStyle = '#888';
  ctx.font = '12px sans-serif';
  ctx.fillText('Authorized Signature — FoodBridge Initiative', 400, 490);

  // Download
  const link = document.createElement('a');
  link.download = 'foodbridge-certificate.png';
  link.href = canvas.toDataURL('image/png');
  link.click();
  toast('Certificate Generated! 🎓', 'Your donation certificate has been downloaded.', 'success');
}

/* ─── CARBON CALCULATOR ─────────────────────────────────── */
function calculateCarbon() {
  const kg   = parseFloat(document.getElementById('carbonKg')?.value) || 0;
  const type = document.getElementById('carbonFoodType')?.value || 'vegetable';
  if (kg <= 0) { toast('Enter quantity', 'Please enter a valid food quantity.', 'warning'); return; }

  // kg CO2e per kg food (approximate)
  const factors = { vegetable: 2.5, meat: 27.0, dairy: 3.5, bread: 1.4 };
  const factor  = factors[type] || 2.5;
  const co2     = (kg * factor).toFixed(1);
  const trees   = (kg * factor / 21).toFixed(1);  // ~21kg CO2 per tree per year
  const cars    = (kg * factor / 2.3).toFixed(1); // ~2.3kg CO2 per km

  const result = document.getElementById('carbonResult');
  result.classList.add('visible');
  result.innerHTML = `
    <h4>🌍 Environmental Impact of Saving ${kg}kg of ${type}</h4>
    <div class="carbon-row"><span>CO₂ Emissions Prevented</span><strong>${co2} kg CO₂e</strong></div>
    <div class="carbon-row"><span>Equivalent Tree Absorption</span><strong>${trees} trees/year</strong></div>
    <div class="carbon-row"><span>Car Distance Equivalent</span><strong>${cars} km not driven</strong></div>
    <div class="carbon-row"><span>Families Fed (estimate)</span><strong>${Math.ceil(kg / 2)} families</strong></div>`;
  toast('Impact Calculated! 🌿', `Saving ${kg}kg prevents ${co2}kg of CO₂.`, 'success');
}

/* ─── FAQ ACCORDION ─────────────────────────────────────── */
function initFAQ() {
  document.querySelectorAll('.faq-item').forEach(item => {
    item.querySelector('.faq-q')?.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });
}

/* ─── CONTACT FORM ──────────────────────────────────────── */
function initContactForm() {
  document.getElementById('contactForm')?.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateForm('contactForm', ['ctName', 'ctEmail', 'ctMessage'])) return;
    document.getElementById('contactForm').reset();
    toast('Message Sent! ✉️', 'We will get back to you within 24 hours.', 'success');
  });
}

/* ─── EMERGENCY MODAL ───────────────────────────────────── */
function openEmergencyModal()  { document.getElementById('emergencyModal')?.classList.remove('hidden'); }
function closeEmergencyModal() { document.getElementById('emergencyModal')?.classList.add('hidden'); }

function initEmergencyForm() {
  document.getElementById('emergencyForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const org      = document.getElementById('emgOrg')?.value.trim();
    const location = document.getElementById('emgLocation')?.value.trim();
    const people   = document.getElementById('emgPeople')?.value;
    const urgency  = document.getElementById('emgUrgency')?.value;
    if (!org || !location || !people) { toast('Fill Required Fields', 'Please complete the form.', 'warning'); return; }
    closeEmergencyModal();
    document.getElementById('emergencyForm').reset();
    toast('🚨 Emergency Request Sent!', `Help is being arranged for ${people} people in ${urgency}.`, 'success');
  });
}

/* ─── WEATHER WIDGET ────────────────────────────────────── */
function initWeather() {
  const widget = document.getElementById('weatherWidget');
  if (!navigator.geolocation || !widget) return;
  navigator.geolocation.getCurrentPosition(async pos => {
    try {
      const { latitude: lat, longitude: lng } = pos.coords;
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`;
      const res  = await fetch(url);
      const data = await res.json();
      const temp = Math.round(data.current_weather?.temperature || 0);
      const wind = data.current_weather?.windspeed || 0;

      document.getElementById('weatherTemp').textContent = `${temp}°C`;
      // Reverse geocode via nominatim
      try {
        const geo = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const geoData = await geo.json();
        const city = geoData.address?.city || geoData.address?.town || 'Your City';
        document.getElementById('weatherCity').textContent = city;
      } catch { document.getElementById('weatherCity').textContent = 'Local'; }

      const delivery = temp > 40 ? '⚠️ Very Hot' : temp < 5 ? '❄️ Cold Alert' : wind > 40 ? '🌬️ Windy' : '✅ Good for delivery';
      document.getElementById('weatherDelivery').textContent = delivery;
    } catch {
      widget.style.display = 'none';
    }
  }, () => { widget.style.display = 'none'; });
}

/* ─── REAL-TIME CLOCK ───────────────────────────────────── */
function initClock() {
  const el = document.getElementById('footerClock');
  if (!el) return;
  const update = () => {
    el.textContent = new Date().toLocaleString('en-IN', {
      weekday: 'short', day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  };
  update();
  setInterval(update, 1000);
}

/* ─── EXPIRY WARNING SYSTEM ─────────────────────────────── */
function initExpiryWatcher() {
  setInterval(() => {
    const soon = State.donations.filter(d => {
      if (d.status !== 'available') return false;
      const diff = new Date(d.availableUntil) - Date.now();
      return diff > 0 && diff < 1800000; // within 30 min
    });
    soon.forEach(d => {
      if (!d._warnedExpiry) {
        d._warnedExpiry = true;
        toast('⚠️ Expiring Soon', `${d.orgName}'s donation expires within 30 minutes!`, 'warning');
      }
    });
    // Remove expired
    const hasExpired = State.donations.some(d => d.status === 'available' && new Date(d.availableUntil) < new Date());
    if (hasExpired) {
      State.donations.forEach(d => {
        if (d.status === 'available' && new Date(d.availableUntil) < new Date()) {
          d.status = 'expired';
        }
      });
      save('donations', State.donations);
      renderListings();
    }
  }, 60000);
}

/* ─── SCROLL ANIMATIONS ─────────────────────────────────── */
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.opacity = '1';
        e.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.1 });

  const targets = document.querySelectorAll('.step-item, .story-card, .dash-card, .impact-item, .faq-item');
  targets.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = `opacity .5s ease ${i * 0.07}s, transform .5s ease ${i * 0.07}s`;
    observer.observe(el);
  });
}

/* ─── MOBILE NAV ────────────────────────────────────────── */
// (handled in initNavbar)

/* ─── AI RECOMMENDATION PLACEHOLDER ────────────────────── */
function initAIRecommendations() {
  // Placeholder: suggest nearest NGO when donation is posted
  // In production, this would call an AI API
}

/* ─── NEARBY NGO SUGGESTION ENGINE ─────────────────────── */
function findNearestNGO(lat, lng) {
  if (!lat || !lng || State.ngos.length === 0) return null;
  const toRad = deg => deg * Math.PI / 180;
  let nearest = null, minDist = Infinity;
  State.ngos.forEach(ngo => {
    if (!ngo.lat || !ngo.lng) return;
    const R = 6371;
    const dLat = toRad(ngo.lat - lat);
    const dLng = toRad(ngo.lng - lng);
    const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat)) * Math.cos(toRad(ngo.lat)) * Math.sin(dLng/2)**2;
    const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    if (dist < minDist) { minDist = dist; nearest = { ...ngo, dist: dist.toFixed(1) }; }
  });
  return nearest;
}

/* ─── MODAL CLOSE ON OVERLAY ────────────────────────────── */
function initModalClose() {
  document.getElementById('pickupModal')?.addEventListener('click', function(e) {
    if (e.target === this) closePickupModal();
  });
  document.getElementById('emergencyModal')?.addEventListener('click', function(e) {
    if (e.target === this) closeEmergencyModal();
  });
}

/* ─── OFFLINE SUPPORT MOCKUP ────────────────────────────── */
function initOfflineSupport() {
  window.addEventListener('online',  () => toast('Back Online 🌐', 'Connection restored.', 'success'));
  window.addEventListener('offline', () => toast('Offline Mode 📡', 'Working with cached data.', 'warning'));
}

/* ─── PWA MANIFEST (dynamic) ────────────────────────────── */
function initPWAMeta() {
  const meta = document.createElement('link');
  meta.rel = 'manifest';
  meta.href = "data:application/json," + encodeURIComponent(JSON.stringify({
    name: 'FoodBridge',
    short_name: 'FoodBridge',
    start_url: '/',
    display: 'standalone',
    background_color: '#2E7D32',
    theme_color: '#2E7D32',
    icons: [{ src: 'https://via.placeholder.com/192x192/2E7D32/ffffff?text=FB', sizes: '192x192', type: 'image/png' }]
  }));
  document.head.appendChild(meta);
}

/* ─── MAIN INIT ─────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Seed & setup
  seedData();
  initTheme();
  hideLoader();
  initNavbar();

  // Theme toggle
  document.getElementById('themeToggle')?.addEventListener('click', toggleTheme);

  // Core UI
  initStatsStrip();
  initImpactCounters();
  initScrollAnimations();

  // Map
  initMap();

  // Forms
  initDonationForm();
  initNGOForm();
  initVolunteerForm();
  initContactForm();
  initEmergencyForm();

  // Listings
  initListingFilters();
  renderListings();

  // Dashboard
  initDashTabs();
  updateDashboard();
  initCharts();

  // FAQ & FAQ
  initFAQ();

  // Utility
  initModalClose();
  initClock();
  initWeather();
  initExpiryWatcher();
  initOfflineSupport();
  initPWAMeta();

  // Welcome toast
  setTimeout(() => {
    toast('Welcome to FoodBridge! 🌿', 'Connecting donors with communities in need.', 'info');
  }, 2500);
});

/* ─── EXPOSE GLOBALS for inline onclick ─────────────────── */
window.scrollToSection    = scrollToSection;
window.resetDonationForm  = resetDonationForm;
window.requestPickup      = requestPickup;
window.viewOnMap          = viewOnMap;
window.closePickupModal   = closePickupModal;
window.openEmergencyModal = openEmergencyModal;
window.closeEmergencyModal= closeEmergencyModal;
window.exportData         = exportData;
window.generateCertificate= generateCertificate;
window.calculateCarbon    = calculateCarbon;
