document.addEventListener('DOMContentLoaded', () => {
  const API_BASE = '/api';
  let token = localStorage.getItem('adeomotayo_admin_token');

  // DOM Elements
  const loginWrapper = document.getElementById('loginWrapper');
  const adminLayout = document.getElementById('adminLayout');
  const loginForm = document.getElementById('loginForm');
  const loginError = document.getElementById('loginError');

  // Check initial authentication
  if (token) {
    verifyToken();
  } else {
    showLogin();
  }

  // Handle Login Submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('loginUsername').value;
      const password = document.getElementById('loginPassword').value;
      loginError.style.display = 'none';

      try {
        const res = await fetch(`${API_BASE}/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (res.ok && data.token) {
          token = data.token;
          localStorage.setItem('adeomotayo_admin_token', token);
          showDashboard(data.mustChangePassword);
        } else {
          loginError.textContent = data.error || 'Invalid credentials.';
          loginError.style.display = 'block';
        }
      } catch (err) {
        loginError.textContent = 'Server connection error. Please try again.';
        loginError.style.display = 'block';
      }
    });
  }

  async function verifyToken() {
    try {
      const res = await fetch(`${API_BASE}/auth/verify`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        showDashboard(data.mustChangePassword);
      } else {
        logout();
      }
    } catch (err) {
      logout();
    }
  }

  function showLogin() {
    if (loginWrapper) loginWrapper.style.display = 'flex';
    if (adminLayout) adminLayout.style.display = 'none';
  }

  function showDashboard(mustChangePassword = false) {
    if (loginWrapper) loginWrapper.style.display = 'none';
    if (adminLayout) adminLayout.style.display = 'flex';

    // Show alert banner if default password hasn't been changed
    const passAlert = document.getElementById('passwordChangeAlert');
    if (passAlert) {
      passAlert.style.display = mustChangePassword ? 'flex' : 'none';
    }

    loadOverview();
    setupNavigation();
  }

  function logout() {
    token = null;
    localStorage.removeItem('adeomotayo_admin_token');
    showLogin();
  }

  document.querySelectorAll('.logout-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      logout();
    });
  });

  // Sidebar Navigation Logic
  function setupNavigation() {
    const navItems = document.querySelectorAll('.admin-sidebar-nav .nav-item');
    const sections = document.querySelectorAll('.admin-section');

    navItems.forEach(item => {
      item.addEventListener('click', () => {
        const target = item.getAttribute('data-target');
        if (!target) return;

        navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        sections.forEach(s => s.style.display = 'none');
        const targetSection = document.getElementById(target);
        if (targetSection) targetSection.style.display = 'block';

        // Load section content dynamically
        if (target === 'sec-overview') loadOverview();
        if (target === 'sec-homepage') loadHomepageAdmin();
        if (target === 'sec-services') loadServicesAdmin();
        if (target === 'sec-projects') loadProjectsAdmin();
        if (target === 'sec-about') loadAboutAdmin();
        if (target === 'sec-faqs') loadFaqsAdmin();
        if (target === 'sec-testimonials') loadTestimonialsAdmin();
        if (target === 'sec-messages') loadMessagesAdmin();
        if (target === 'sec-divisions') loadDivisionsAdmin();
        if (target === 'sec-settings') loadSettingsAdmin();
        if (target === 'sec-media') loadMediaAdmin();
      });
    });
  }

  // 1. OVERVIEW SECTION
  async function loadOverview() {
    try {
      const res = await fetch(`${API_BASE}/admin/overview`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      document.getElementById('metricServices').textContent = data.servicesCount || 0;
      document.getElementById('metricProjects').textContent = data.projectsCount || 0;
      document.getElementById('metricMessages').textContent = data.messagesCount || 0;
      document.getElementById('metricUnread').textContent = data.unreadMessagesCount || 0;
      document.getElementById('metricTestimonials').textContent = data.testimonialsCount || 0;

      // Render recent enquiries table
      const tbody = document.getElementById('recentEnquiriesTbody');
      if (tbody && data.recentEnquiries) {
        tbody.innerHTML = data.recentEnquiries.map(e => `
          <tr>
            <td><strong>${e.name}</strong><br><small>${e.email}</small></td>
            <td>${e.service}</td>
            <td>${new Date(e.date).toLocaleDateString()}</td>
            <td><span class="badge-status ${e.read ? 'badge-read' : 'badge-unread'}">${e.read ? 'Read' : 'Unread'}</span></td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.error('Error loading overview:', err);
    }
  }

  // 2. HOMEPAGE MANAGEMENT
  async function loadHomepageAdmin() {
    try {
      const res = await fetch(`${API_BASE}/content`);
      const data = await res.json();
      const hero = data.hero || {};
      const about = data.aboutIntro || {};

      document.getElementById('adminHeroHeadline').value = hero.headline || '';
      document.getElementById('adminHeroSupporting').value = hero.supportingText || '';
      document.getElementById('adminHeroBg').value = hero.bgImage || '';
      document.getElementById('adminIntroHeading').value = about.heading || '';
      document.getElementById('adminIntroCopy').value = about.copy || '';
      document.getElementById('adminIntroImg').value = about.image || '';
    } catch (err) {
      console.error('Error loading homepage admin:', err);
    }
  }

  const saveHomepageBtn = document.getElementById('saveHomepageBtn');
  if (saveHomepageBtn) {
    saveHomepageBtn.addEventListener('click', async () => {
      const hero = {
        headline: document.getElementById('adminHeroHeadline').value,
        supportingText: document.getElementById('adminHeroSupporting').value,
        bgImage: document.getElementById('adminHeroBg').value
      };
      const aboutIntro = {
        heading: document.getElementById('adminIntroHeading').value,
        copy: document.getElementById('adminIntroCopy').value,
        image: document.getElementById('adminIntroImg').value
      };

      try {
        const res = await fetch(`${API_BASE}/admin/homepage`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ hero, aboutIntro })
        });
        const result = await res.json();
        if (res.ok) alert('Homepage content updated successfully!');
      } catch (err) {
        alert('Failed to save homepage settings.');
      }
    });
  }

  // 3. AGRICULTURAL SERVICES MANAGEMENT
  async function loadServicesAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/services`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const services = await res.json();
      const tbody = document.getElementById('adminServicesTbody');
      if (tbody) {
        tbody.innerHTML = services.map(s => `
          <tr>
            <td><img src="${s.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;" /></td>
            <td><strong>${s.name}</strong></td>
            <td>${s.category}</td>
            <td><span class="badge-status ${s.published ? 'badge-published' : 'badge-draft'}">${s.published ? 'Published' : 'Draft'}</span></td>
            <td>
              <button class="btn btn-secondary btn-sm edit-service-btn" data-id="${s.id}"><i class="fas fa-edit"></i> Edit</button>
              <button class="btn btn-danger btn-sm delete-service-btn" data-id="${s.id}"><i class="fas fa-trash"></i> Delete</button>
            </td>
          </tr>
        `).join('');

        // Attach edit & delete handlers
        tbody.querySelectorAll('.delete-service-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (confirm('Are you sure you want to delete this service?')) {
              const id = btn.getAttribute('data-id');
              await fetch(`${API_BASE}/admin/services/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadServicesAdmin();
            }
          });
        });

        tbody.querySelectorAll('.edit-service-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const s = services.find(item => item.id === id);
            if (s) openServiceFormModal(s);
          });
        });
      }
    } catch (err) {
      console.error('Error loading services:', err);
    }
  }

  const addServiceBtn = document.getElementById('addServiceBtn');
  if (addServiceBtn) {
    addServiceBtn.addEventListener('click', () => openServiceFormModal());
  }

  function openServiceFormModal(service = null) {
    const modal = document.getElementById('serviceFormModal');
    document.getElementById('serviceFormId').value = service ? service.id : '';
    document.getElementById('serviceFormName').value = service ? service.name : '';
    document.getElementById('serviceFormCategory').value = service ? service.category : 'Crop Production';
    document.getElementById('serviceFormShortDesc').value = service ? service.shortDesc : '';
    document.getElementById('serviceFormFullDesc').value = service ? service.fullDesc : '';
    document.getElementById('serviceFormImage').value = service ? service.image : '/assets/crop_production.jpg';
    document.getElementById('serviceFormIcon').value = service ? service.icon : 'sprout';
    document.getElementById('serviceFormPublished').checked = service ? service.published : true;
    modal.classList.add('active');
  }

  const serviceForm = document.getElementById('adminServiceForm');
  if (serviceForm) {
    serviceForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('serviceFormId').value;
      const body = {
        name: document.getElementById('serviceFormName').value,
        category: document.getElementById('serviceFormCategory').value,
        shortDesc: document.getElementById('serviceFormShortDesc').value,
        fullDesc: document.getElementById('serviceFormFullDesc').value,
        image: document.getElementById('serviceFormImage').value,
        icon: document.getElementById('serviceFormIcon').value,
        published: document.getElementById('serviceFormPublished').checked
      };

      const method = id ? 'PUT' : 'POST';
      const url = id ? `${API_BASE}/admin/services/${id}` : `${API_BASE}/admin/services`;

      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify(body)
      });

      closeModal('serviceFormModal');
      loadServicesAdmin();
    });
  }

  // 4. MESSAGES & ENQUIRIES MANAGEMENT
  async function loadMessagesAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/enquiries`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const enquiries = await res.json();
      const tbody = document.getElementById('adminMessagesTbody');
      if (tbody) {
        tbody.innerHTML = enquiries.map(e => `
          <tr style="${!e.read ? 'font-weight: bold; background-color: #FEFCE8;' : ''}">
            <td>${new Date(e.date).toLocaleString()}</td>
            <td><strong>${e.name}</strong><br><small>${e.email} | ${e.phone}</small></td>
            <td>${e.service}</td>
            <td><span class="badge-status ${e.read ? 'badge-read' : 'badge-unread'}">${e.read ? 'Read' : 'New'}</span></td>
            <td>
              <button class="btn btn-secondary btn-sm view-msg-btn" data-id="${e.id}"><i class="fas fa-eye"></i> View</button>
              <button class="btn btn-danger btn-sm delete-msg-btn" data-id="${e.id}"><i class="fas fa-trash"></i></button>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.view-msg-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-id');
            const enquiry = enquiries.find(item => item.id === id);
            if (enquiry) openMessageDetailModal(enquiry);
          });
        });

        tbody.querySelectorAll('.delete-msg-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (confirm('Delete this message?')) {
              const id = btn.getAttribute('data-id');
              await fetch(`${API_BASE}/admin/enquiries/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadMessagesAdmin();
            }
          });
        });
      }
    } catch (err) {
      console.error('Error loading enquiries:', err);
    }
  }

  function openMessageDetailModal(enquiry) {
    // Mark as read
    fetch(`${API_BASE}/admin/enquiries/${enquiry.id}/read`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ read: true })
    });

    const modal = document.getElementById('messageDetailModal');
    document.getElementById('msgName').textContent = enquiry.name;
    document.getElementById('msgCompany').textContent = enquiry.company;
    document.getElementById('msgEmail').textContent = enquiry.email;
    document.getElementById('msgPhone').textContent = enquiry.phone;
    document.getElementById('msgService').textContent = enquiry.service;
    document.getElementById('msgLocation').textContent = enquiry.location;
    document.getElementById('msgText').textContent = enquiry.message;

    const waBtn = document.getElementById('msgReplyWaBtn');
    const cleanPhone = enquiry.phone.replace(/[^0-9]/g, '');
    if (waBtn && cleanPhone) {
      waBtn.href = `https://wa.me/${cleanPhone}?text=Hello%20${encodeURIComponent(enquiry.name)},%20thank%20you%20for%20reaching%20out%20to%20Adeomotayo%20Limited.`;
    }

    modal.classList.add('active');
  }

  // 5. CONTACT & SETTINGS MANAGEMENT
  async function loadSettingsAdmin() {
    try {
      const res = await fetch(`${API_BASE}/content`);
      const data = await res.json();
      const settings = data.settings || {};

      document.getElementById('settPhone').value = settings.phone || '';
      document.getElementById('settEmail').value = settings.email || '';
      document.getElementById('settWhatsapp').value = settings.whatsapp || '';
      document.getElementById('settAddress').value = settings.address || '';
      document.getElementById('settHours').value = settings.businessHours || '';
      document.getElementById('settSeoTitle').value = settings.seoDefaults?.title || '';
      document.getElementById('settSeoDesc').value = settings.seoDefaults?.description || '';
    } catch (err) {
      console.error('Error loading settings:', err);
    }
  }

  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', async () => {
      const body = {
        phone: document.getElementById('settPhone').value,
        email: document.getElementById('settEmail').value,
        whatsapp: document.getElementById('settWhatsapp').value,
        address: document.getElementById('settAddress').value,
        businessHours: document.getElementById('settHours').value,
        seoDefaults: {
          title: document.getElementById('settSeoTitle').value,
          description: document.getElementById('settSeoDesc').value
        }
      };

      try {
        const res = await fetch(`${API_BASE}/admin/settings`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body)
        });
        if (res.ok) alert('Settings updated successfully!');
      } catch (err) {
        alert('Failed to save settings.');
      }
    });
  }

  // 6. PROJECTS MANAGEMENT
  async function loadProjectsAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/projects`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const projects = await res.json();
      const tbody = document.getElementById('adminProjectsTbody');
      if (tbody) {
        tbody.innerHTML = projects.map(p => `
          <tr>
            <td><img src="${p.image}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;" /></td>
            <td><strong>${p.title}</strong></td>
            <td>${p.category}</td>
            <td>${p.location}</td>
            <td><span class="badge-status ${p.published ? 'badge-published' : 'badge-draft'}">${p.published ? 'Published' : 'Draft'}</span></td>
            <td>
              <button class="btn btn-danger btn-sm delete-project-btn" data-id="${p.id}"><i class="fas fa-trash"></i></button>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.delete-project-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (confirm('Delete project?')) {
              const id = btn.getAttribute('data-id');
              await fetch(`${API_BASE}/admin/projects/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadProjectsAdmin();
            }
          });
        });
      }
    } catch (err) {
      console.error('Error loading projects:', err);
    }
  }

  // 7. FAQS MANAGEMENT
  async function loadFaqsAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/faqs`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const faqs = await res.json();
      const tbody = document.getElementById('adminFaqsTbody');
      if (tbody) {
        tbody.innerHTML = faqs.map(f => `
          <tr>
            <td><strong>${f.question}</strong></td>
            <td>${f.answer}</td>
            <td><span class="badge-status ${f.published ? 'badge-published' : 'badge-draft'}">${f.published ? 'Published' : 'Draft'}</span></td>
            <td>
              <button class="btn btn-danger btn-sm delete-faq-btn" data-id="${f.id}"><i class="fas fa-trash"></i></button>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.delete-faq-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (confirm('Delete FAQ?')) {
              const id = btn.getAttribute('data-id');
              await fetch(`${API_BASE}/admin/faqs/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadFaqsAdmin();
            }
          });
        });
      }
    } catch (err) {
      console.error('Error loading faqs:', err);
    }
  }

  // 8. TESTIMONIALS MANAGEMENT
  async function loadTestimonialsAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/testimonials`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const testimonials = await res.json();
      const tbody = document.getElementById('adminTestimonialsTbody');
      if (tbody) {
        tbody.innerHTML = testimonials.map(t => `
          <tr>
            <td><strong>${t.name}</strong><br><small>${t.company}</small></td>
            <td>"${t.testimonial}"</td>
            <td>${'★'.repeat(t.rating)}</td>
            <td><span class="badge-status ${t.published ? 'badge-published' : 'badge-draft'}">${t.published ? 'Published' : 'Draft'}</span></td>
            <td>
              <button class="btn btn-danger btn-sm delete-test-btn" data-id="${t.id}"><i class="fas fa-trash"></i></button>
            </td>
          </tr>
        `).join('');

        tbody.querySelectorAll('.delete-test-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (confirm('Delete testimonial?')) {
              const id = btn.getAttribute('data-id');
              await fetch(`${API_BASE}/admin/testimonials/${id}`, {
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
              });
              loadTestimonialsAdmin();
            }
          });
        });
      }
    } catch (err) {
      console.error('Error loading testimonials:', err);
    }
  }

  // 9. DIVISIONS MANAGEMENT
  async function loadDivisionsAdmin() {
    try {
      const res = await fetch(`${API_BASE}/content`);
      const data = await res.json();
      const div = data.divisions || {};

      document.getElementById('divReDesc').value = div.realEstate?.description || '';
      document.getElementById('divReStatus').value = div.realEstate?.status || 'Coming Soon';
      document.getElementById('divPrDesc').value = div.printing?.description || '';
      document.getElementById('divPrStatus').value = div.printing?.status || 'Coming Soon';
    } catch (err) {
      console.error('Error loading divisions:', err);
    }
  }

  const saveDivisionsBtn = document.getElementById('saveDivisionsBtn');
  if (saveDivisionsBtn) {
    saveDivisionsBtn.addEventListener('click', async () => {
      const body = {
        realEstate: {
          description: document.getElementById('divReDesc').value,
          status: document.getElementById('divReStatus').value
        },
        printing: {
          description: document.getElementById('divPrDesc').value,
          status: document.getElementById('divPrStatus').value
        }
      };

      try {
        const res = await fetch(`${API_BASE}/admin/divisions`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify(body)
        });
        if (res.ok) alert('Divisions updated successfully!');
      } catch (err) {
        alert('Failed to update divisions.');
      }
    });
  }

  // 10. MEDIA LIBRARY
  async function loadMediaAdmin() {
    try {
      const res = await fetch(`${API_BASE}/admin/media`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const files = await res.json();
      const grid = document.getElementById('mediaLibraryGrid');
      if (grid) {
        grid.innerHTML = files.map(f => `
          <div class="why-card" style="flex-direction: column; align-items: center; text-align: center;">
            <img src="${f.url}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px;" />
            <span style="font-size: 0.8rem; margin-top: 0.5rem; word-break: break-all;">${f.name}</span>
            <button class="btn btn-secondary btn-sm copy-media-url" data-url="${f.url}" style="margin-top: 0.5rem;">Copy URL</button>
          </div>
        `).join('');

        grid.querySelectorAll('.copy-media-url').forEach(btn => {
          btn.addEventListener('click', () => {
            navigator.clipboard.writeText(btn.getAttribute('data-url'));
            alert('Image URL copied to clipboard!');
          });
        });
      }
    } catch (err) {
      console.error('Error loading media:', err);
    }
  }

  // 11. ADMIN PASSWORD CHANGE
  const changePassForm = document.getElementById('changePasswordForm');
  if (changePassForm) {
    changePassForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const currentPassword = document.getElementById('currPassword').value;
      const newPassword = document.getElementById('newPassword').value;

      try {
        const res = await fetch(`${API_BASE}/auth/change-password`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({ currentPassword, newPassword })
        });
        const result = await res.json();
        if (res.ok) {
          alert('Password updated successfully!');
          document.getElementById('passwordChangeAlert').style.display = 'none';
          changePassForm.reset();
        } else {
          alert(result.error || 'Failed to change password.');
        }
      } catch (err) {
        alert('Server error while changing password.');
      }
    });
  }
});
