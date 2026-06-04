// ===== LogiTrack — Shipment Tracker App =====

(function () {
  'use strict';

  // ---- Sidebar Toggle ----
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebarOverlay = document.getElementById('sidebar-overlay');

  function toggleSidebar() {
    document.body.classList.toggle('sidebar-open');
  }

  function closeSidebar() {
    document.body.classList.remove('sidebar-open');
  }

  sidebarToggle.addEventListener('click', toggleSidebar);
  sidebarOverlay.addEventListener('click', closeSidebar);

  // Close sidebar on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('sidebar-open')) {
      closeSidebar();
    }
  });

  // ---- DOM References ----
  const form = document.getElementById('shipment-form');
  const trackingInput = document.getElementById('tracking-id');
  const itemInput = document.getElementById('item-name');
  const originInput = document.getElementById('origin');
  const destInput = document.getElementById('destination');
  const statusSelect = document.getElementById('status');
  const shipmentsList = document.getElementById('shipments-list');
  const emptyState = document.getElementById('empty-state');
  const searchInput = document.getElementById('search-input');
  const filterTabs = document.getElementById('filter-tabs');
  const toggleFormBtn = document.getElementById('toggle-form-btn');
  const deleteModal = document.getElementById('delete-modal');
  const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
  const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
  const toastContainer = document.getElementById('toast-container');

  // Stats
  const statTotal = document.querySelector('#stat-total .stat-value');
  const statPending = document.querySelector('#stat-pending .stat-value');
  const statTransit = document.querySelector('#stat-transit .stat-value');
  const statDelivered = document.querySelector('#stat-delivered .stat-value');

  // ---- State ----
  const STORAGE_KEY = 'logitrack_shipments';
  let shipments = loadShipments();
  let activeFilter = 'all';
  let searchQuery = '';
  let pendingDeleteId = null;

  // ---- LocalStorage ----
  function loadShipments() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  function saveShipments() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(shipments));
  }

  // ---- Stats ----
  function updateStats() {
    const total = shipments.length;
    const pending = shipments.filter(s => s.status === 'Pending').length;
    const transit = shipments.filter(s => s.status === 'In Transit').length;
    const delivered = shipments.filter(s => s.status === 'Delivered').length;

    animateCount(statTotal, total);
    animateCount(statPending, pending);
    animateCount(statTransit, transit);
    animateCount(statDelivered, delivered);
  }

  function animateCount(el, target) {
    const current = parseInt(el.textContent) || 0;
    if (current === target) return;

    const duration = 350;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(current + (target - current) * eased);
      if (progress < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  // ---- Rendering ----
  function getFilteredShipments() {
    return shipments.filter(s => {
      const matchesFilter = activeFilter === 'all' || s.status === activeFilter;
      const query = searchQuery.toLowerCase();
      const matchesSearch =
        !query ||
        s.trackingId.toLowerCase().includes(query) ||
        s.itemName.toLowerCase().includes(query) ||
        s.origin.toLowerCase().includes(query) ||
        s.destination.toLowerCase().includes(query) ||
        s.status.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }

  function statusClass(status) {
    if (status === 'Pending') return 'pending';
    if (status === 'In Transit') return 'in-transit';
    if (status === 'Delivered') return 'delivered';
    return '';
  }

  function renderShipments() {
    const filtered = getFilteredShipments();
    shipmentsList.innerHTML = '';

    if (filtered.length === 0) {
      emptyState.classList.add('visible');
      if (shipments.length > 0) {
        emptyState.querySelector('h3').textContent = 'No matches found';
        emptyState.querySelector('p').textContent = 'Try adjusting your search or filter criteria.';
      } else {
        emptyState.querySelector('h3').textContent = 'No shipments yet';
        emptyState.querySelector('p').textContent = 'Add your first shipment using the form above to start tracking.';
      }
    } else {
      emptyState.classList.remove('visible');
    }

    filtered.forEach((shipment, index) => {
      const card = document.createElement('div');
      card.className = 'shipment-card';
      card.style.animationDelay = `${index * 0.05}s`;
      card.dataset.id = shipment.id;

      card.innerHTML = `
        <div class="card-info">
          <span class="card-tracking">${escapeHtml(shipment.trackingId)}</span>
          <span class="card-item-name">${escapeHtml(shipment.itemName)}</span>
          <span class="card-route">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="10" r="3"></circle>
              <path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z"></path>
            </svg>
            ${escapeHtml(shipment.origin)}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="5" y1="12" x2="19" y2="12"></line>
              <polyline points="12 5 19 12 12 19"></polyline>
            </svg>
            ${escapeHtml(shipment.destination)}
          </span>
          <span class="status-badge ${statusClass(shipment.status)}">${escapeHtml(shipment.status)}</span>
        </div>
        <div class="card-actions">
          <button class="action-btn edit-btn" data-id="${shipment.id}" aria-label="Update status" title="Update Status">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <button class="action-btn delete-btn" data-id="${shipment.id}" aria-label="Delete shipment" title="Delete Shipment">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"></polyline>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
          </button>
        </div>
      `;

      shipmentsList.appendChild(card);
    });

    updateStats();
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ---- Add Shipment ----
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const shipment = {
      id: generateId(),
      trackingId: trackingInput.value.trim(),
      itemName: itemInput.value.trim(),
      origin: originInput.value.trim(),
      destination: destInput.value.trim(),
      status: statusSelect.value,
      createdAt: new Date().toISOString(),
    };

    shipments.unshift(shipment);
    saveShipments();
    renderShipments();
    form.reset();
    trackingInput.focus();

    showToast('Shipment added successfully!', 'success');
  });

  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ---- Update Status (inline) ----
  shipmentsList.addEventListener('click', function (e) {
    const editBtn = e.target.closest('.edit-btn');
    const deleteBtn = e.target.closest('.delete-btn');

    if (editBtn) {
      const id = editBtn.dataset.id;
      const card = editBtn.closest('.shipment-card');
      const badge = card.querySelector('.status-badge');
      const shipment = shipments.find(s => s.id === id);
      if (!shipment) return;

      // Replace badge with select dropdown
      const select = document.createElement('select');
      select.className = 'status-select';
      select.innerHTML = `
        <option value="Pending" ${shipment.status === 'Pending' ? 'selected' : ''}>Pending</option>
        <option value="In Transit" ${shipment.status === 'In Transit' ? 'selected' : ''}>In Transit</option>
        <option value="Delivered" ${shipment.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
      `;

      badge.replaceWith(select);
      select.focus();

      function commitChange() {
        const newStatus = select.value;
        if (newStatus !== shipment.status) {
          shipment.status = newStatus;
          saveShipments();
          showToast(`Status updated to "${newStatus}"`, 'info');
        }
        renderShipments();
      }

      select.addEventListener('change', commitChange);
      select.addEventListener('blur', commitChange);
    }

    if (deleteBtn) {
      pendingDeleteId = deleteBtn.dataset.id;
      deleteModal.classList.add('active');
    }
  });

  // ---- Delete Shipment ----
  confirmDeleteBtn.addEventListener('click', function () {
    if (pendingDeleteId) {
      shipments = shipments.filter(s => s.id !== pendingDeleteId);
      saveShipments();
      renderShipments();
      showToast('Shipment deleted', 'warning');
    }
    closeDeleteModal();
  });

  cancelDeleteBtn.addEventListener('click', closeDeleteModal);

  deleteModal.addEventListener('click', function (e) {
    if (e.target === deleteModal) closeDeleteModal();
  });

  function closeDeleteModal() {
    deleteModal.classList.remove('active');
    pendingDeleteId = null;
  }

  // ---- Search ----
  searchInput.addEventListener('input', function () {
    searchQuery = this.value;
    renderShipments();
  });

  // ---- Filter Tabs ----
  filterTabs.addEventListener('click', function (e) {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;

    filterTabs.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeFilter = btn.dataset.filter;
    renderShipments();
  });

  // ---- Toggle Form ----
  toggleFormBtn.addEventListener('click', function () {
    form.classList.toggle('collapsed');
    toggleFormBtn.classList.toggle('collapsed');
  });

  // ---- Toast Notifications ----
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
      success: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>',
      info: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>',
      warning: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
      error: '<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
    };

    toast.innerHTML = `${icons[type] || icons.info}<span>${message}</span>`;
    toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('toast-out');
      toast.addEventListener('animationend', () => toast.remove());
    }, 3000);
  }

  // ---- Keyboard: Escape to close modal ----
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && deleteModal.classList.contains('active')) {
      closeDeleteModal();
    }
  });

  // ---- Init ----
  renderShipments();
})();
