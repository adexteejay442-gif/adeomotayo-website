document.addEventListener('DOMContentLoaded', () => {
  let siteData = null;

  // Fetch Public Content from API
  fetchContent();

  async function fetchContent() {
    try {
      const response = await fetch('/api/content');
      if (!response.ok) throw new Error('Failed to fetch site content');
      siteData = await response.json();
      renderSite(siteData);
    } catch (err) {
      console.error('Error loading content:', err);
    }
  }

  function renderSite(data) {
    // 1. Settings & Branding
    const settings = data.settings || {};
    document.querySelectorAll('.company-phone').forEach(el => el.textContent = settings.phone || '[Add company phone number]');
    document.querySelectorAll('.company-email').forEach(el => el.textContent = settings.email || '[Add company email]');
    document.querySelectorAll('.company-address').forEach(el => el.textContent = settings.address || '[Add company address]');
    document.querySelectorAll('.company-hours').forEach(el => el.textContent = settings.businessHours || '[Add business hours]');
    document.querySelectorAll('.company-copyright').forEach(el => el.textContent = settings.copyright || '© 2026 Adeomotayo Limited. All Rights Reserved.');

    // WhatsApp Floating Button
    const waNumber = (settings.whatsapp || '').replace(/[^0-9]/g, '');
    const waBtn = document.getElementById('whatsappFloatBtn');
    if (waBtn && waNumber) {
      waBtn.href = `https://wa.me/${waNumber}?text=Hello%20Adeomotayo%20Limited,%20I%20am%20interested%20in%20your%20agricultural%20services.`;
    }

    // Social Links
    if (settings.socialLinks) {
      const socialContainer = document.getElementById('footerSocialLinks');
      if (socialContainer) {
        let html = '';
        if (settings.socialLinks.facebook) html += `<a href="${settings.socialLinks.facebook}" target="_blank" aria-label="Facebook"><i class="fab fa-facebook-f"></i></a>`;
        if (settings.socialLinks.instagram) html += `<a href="${settings.socialLinks.instagram}" target="_blank" aria-label="Instagram"><i class="fab fa-instagram"></i></a>`;
        if (settings.socialLinks.linkedin) html += `<a href="${settings.socialLinks.linkedin}" target="_blank" aria-label="LinkedIn"><i class="fab fa-linkedin-in"></i></a>`;
        if (settings.socialLinks.twitter) html += `<a href="${settings.socialLinks.twitter}" target="_blank" aria-label="Twitter"><i class="fab fa-x-twitter"></i></a>`;
        if (settings.socialLinks.tiktok) html += `<a href="${settings.socialLinks.tiktok}" target="_blank" aria-label="TikTok"><i class="fab fa-tiktok"></i></a>`;
        socialContainer.innerHTML = html;
      }
    }

    // 2. Hero Section
    const hero = data.hero || {};
    const heroHeadline = document.getElementById('heroHeadline');
    const heroSupporting = document.getElementById('heroSupporting');
    const heroBg = document.getElementById('heroBgOverlay');
    if (heroHeadline && hero.headline) heroHeadline.textContent = hero.headline;
    if (heroSupporting && hero.supportingText) heroSupporting.textContent = hero.supportingText;
    if (heroBg && hero.bgImage) heroBg.style.backgroundImage = `url('${hero.bgImage}')`;

    // 3. Quick Intro
    const intro = data.aboutIntro || {};
    const introHeading = document.getElementById('introHeading');
    const introCopy = document.getElementById('introCopy');
    const introImg = document.getElementById('introImg');
    if (introHeading && intro.heading) introHeading.textContent = intro.heading;
    if (introCopy && intro.copy) introCopy.textContent = intro.copy;
    if (introImg && intro.image) introImg.src = intro.image;

    // Mission, Vision & Values
    const missionText = document.getElementById('missionText');
    const visionText = document.getElementById('visionText');
    const valuesChips = document.getElementById('valuesChips');
    if (missionText && intro.mission) missionText.textContent = intro.mission;
    if (visionText && intro.vision) visionText.textContent = intro.vision;
    if (valuesChips && intro.values) {
      valuesChips.innerHTML = intro.values.map(val => `<span class="value-chip"><i class="fas fa-check-circle" style="color: var(--accent-gold); margin-right: 6px;"></i>${val}</span>`).join('');
    }

    // 4. Agricultural Services Grid
    const servicesGrid = document.getElementById('servicesGrid');
    const serviceSelect = document.getElementById('serviceSelect');
    if (servicesGrid && data.services) {
      servicesGrid.innerHTML = data.services.map(s => `
        <div class="service-card" data-id="${s.id}">
          <div>
            <div class="service-icon-box">
              <i class="fas fa-${s.icon || 'sprout'}"></i>
            </div>
            <h3 class="service-title">${s.name}</h3>
            <p class="service-desc">${s.shortDesc}</p>
          </div>
          <a class="service-link view-service-btn" data-id="${s.id}">
            Learn More <i class="fas fa-arrow-right"></i>
          </a>
        </div>
      `).join('');

      // Populate Service Select Dropdown in Enquiry Form
      if (serviceSelect) {
        serviceSelect.innerHTML = `
          <option value="">-- Select a Service --</option>
          ${data.services.map(s => `<option value="${s.name}">${s.name}</option>`).join('')}
          <option value="Real Estate Query">Real Estate Division Inquiry</option>
          <option value="Printing Query">Printing Services Division Inquiry</option>
          <option value="Other">Other Agricultural Service</option>
        `;
      }
    }

    // Featured Services Grid
    const featuredGrid = document.getElementById('featuredServicesGrid');
    if (featuredGrid && data.featuredServices) {
      featuredGrid.innerHTML = data.featuredServices.map(f => `
        <div class="featured-card open-enquiry-card" data-service="${f.title}">
          <img src="${f.image}" alt="${f.title}" class="featured-card-img" />
          <div class="featured-card-overlay">
            <h3 class="featured-card-title">${f.title}</h3>
            <p class="featured-card-desc">${f.description}</p>
            <span class="service-link" style="color: var(--accent-gold);">
              Get Started <i class="fas fa-arrow-right"></i>
            </span>
          </div>
        </div>
      `).join('');
    }

    // 5. Why Choose Us
    const whyGrid = document.getElementById('whyChooseGrid');
    if (whyGrid && data.whyChooseUs) {
      whyGrid.innerHTML = data.whyChooseUs.map(w => `
        <div class="why-card">
          <div class="why-icon">
            <i class="fas fa-${w.icon || 'check-circle'}"></i>
          </div>
          <div>
            <h4 class="why-title">${w.title}</h4>
            <p class="why-desc">${w.description}</p>
          </div>
        </div>
      `).join('');
    }

    // 6. How We Work (Process)
    const processGrid = document.getElementById('processGrid');
    if (processGrid && data.howWeWork) {
      processGrid.innerHTML = data.howWeWork.map(p => `
        <div class="process-card">
          <div class="process-step">${p.step}</div>
          <h4 class="process-title">${p.title}</h4>
          <p class="process-desc">${p.description}</p>
        </div>
      `).join('');
    }

    // 7. Projects / Our Work
    const projectsContainer = document.getElementById('projectsContainer');
    if (projectsContainer) {
      if (data.projects && data.projects.length > 0) {
        projectsContainer.innerHTML = `
          <div class="services-grid">
            ${data.projects.map(p => `
              <div class="service-card">
                <img src="${p.image}" alt="${p.title}" style="width: 100%; height: 180px; object-fit: cover; border-radius: 8px; margin-bottom: 1rem;" />
                <div>
                  <span class="division-card-badge">${p.category}</span>
                  <h3 class="service-title">${p.title}</h3>
                  <p class="service-desc">${p.description}</p>
                  <p style="font-size: 0.85rem; color: var(--text-light); margin-bottom: 1rem;"><i class="fas fa-map-marker-alt"></i> ${p.location}</p>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      } else {
        projectsContainer.innerHTML = `
          <div class="portfolio-empty-box">
            <div class="portfolio-empty-icon"><i class="fas fa-seedling"></i></div>
            <p class="portfolio-empty-text">Our agricultural portfolio is growing. Check back soon to see selected projects and activities from Adeomotayo Limited.</p>
          </div>
        `;
      }
    }

    // 8. Other Business Divisions
    const divisions = data.divisions || {};
    if (divisions.realEstate) {
      const reTitle = document.getElementById('reTitle');
      const reDesc = document.getElementById('reDesc');
      const reImg = document.getElementById('reImg');
      const reBadge = document.getElementById('reBadge');
      if (reTitle) reTitle.textContent = divisions.realEstate.title;
      if (reDesc) reDesc.textContent = divisions.realEstate.description;
      if (reImg && divisions.realEstate.image) reImg.src = divisions.realEstate.image;
      if (reBadge) reBadge.textContent = divisions.realEstate.status || 'Coming Soon';
    }
    if (divisions.printing) {
      const prTitle = document.getElementById('prTitle');
      const prDesc = document.getElementById('prDesc');
      const prImg = document.getElementById('prImg');
      const prBadge = document.getElementById('prBadge');
      if (prTitle) prTitle.textContent = divisions.printing.title;
      if (prDesc) prDesc.textContent = divisions.printing.description;
      if (prImg && divisions.printing.image) prImg.src = divisions.printing.image;
      if (prBadge) prBadge.textContent = divisions.printing.status || 'Coming Soon';
    }

    // 9. FAQs Accordion
    const faqAccordion = document.getElementById('faqAccordion');
    if (faqAccordion && data.faqs) {
      faqAccordion.innerHTML = data.faqs.map(f => `
        <div class="faq-item">
          <div class="faq-header">
            <span>${f.question}</span>
            <i class="fas fa-chevron-down faq-icon"></i>
          </div>
          <div class="faq-body">
            <p>${f.answer}</p>
          </div>
        </div>
      `).join('');

      // Accordion Click Logic
      document.querySelectorAll('.faq-header').forEach(header => {
        header.addEventListener('click', () => {
          const item = header.parentElement;
          item.classList.toggle('active');
        });
      });
    }

    // 10. Customer Testimonials Section
    const testimonialsContainer = document.getElementById('testimonialsContainer');
    if (testimonialsContainer) {
      if (data.testimonials && data.testimonials.length > 0) {
        testimonialsContainer.innerHTML = `
          <div class="testimonials-grid">
            ${data.testimonials.map(t => `
              <div class="testimonial-card">
                <div>
                  <div class="testimonial-stars">${'★'.repeat(t.rating || 5)}</div>
                  <p class="testimonial-text">"${t.testimonial}"</p>
                </div>
                <div class="testimonial-author">
                  <div class="author-avatar">${t.name.charAt(0)}</div>
                  <div>
                    <div class="author-name">${t.name}</div>
                    <div class="author-company">${t.company || 'Client'}</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      } else {
        testimonialsContainer.innerHTML = `
          <div class="portfolio-empty-box">
            <div class="portfolio-empty-icon"><i class="fas fa-quote-right"></i></div>
            <p class="portfolio-empty-text">We value client feedback. Customer testimonials and project success stories will be published here as our agricultural operations expand.</p>
          </div>
        `;
      }
    }

    // Attach Event Listeners to View Service Modals
    attachServiceModalListeners(data.services || []);
  }

  // Service Detail Modal Logic
  function attachServiceModalListeners(services) {
    document.querySelectorAll('.view-service-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const id = btn.getAttribute('data-id');
        const service = services.find(s => s.id === id);
        if (service) {
          openServiceModal(service);
        }
      });
    });

    document.querySelectorAll('.open-enquiry-card').forEach(card => {
      card.addEventListener('click', () => {
        const serviceName = card.getAttribute('data-service');
        scrollToEnquiryForm(serviceName);
      });
    });
  }

  function openServiceModal(service) {
    const modalOverlay = document.getElementById('serviceModalOverlay');
    const modalTitle = document.getElementById('modalServiceTitle');
    const modalCategory = document.getElementById('modalServiceCategory');
    const modalDesc = document.getElementById('modalServiceDesc');
    const modalImg = document.getElementById('modalServiceImg');
    const modalReqBtn = document.getElementById('modalRequestBtn');

    if (modalTitle) modalTitle.textContent = service.name;
    if (modalCategory) modalCategory.textContent = service.category;
    if (modalDesc) modalDesc.textContent = service.fullDesc || service.shortDesc;
    if (modalImg) modalImg.src = service.image;

    if (modalReqBtn) {
      modalReqBtn.onclick = () => {
        closeModal('serviceModalOverlay');
        scrollToEnquiryForm(service.name);
      };
    }

    if (modalOverlay) modalOverlay.classList.add('active');
  }

  function scrollToEnquiryForm(serviceName) {
    const formSection = document.getElementById('contact');
    const serviceSelect = document.getElementById('serviceSelect');
    if (serviceSelect && serviceName) {
      serviceSelect.value = serviceName;
    }
    if (formSection) {
      formSection.scrollIntoView({ behavior: 'smooth' });
    }
  }

  // Modal Close Buttons
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => {
      const overlay = btn.closest('.modal-overlay');
      if (overlay) overlay.classList.remove('active');
    });
  });

  window.closeModal = function(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('active');
  };

  // Mobile Navigation Hamburger Toggle
  const mobileToggleBtn = document.getElementById('mobileToggleBtn');
  const navMenu = document.getElementById('navMenu');
  if (mobileToggleBtn && navMenu) {
    mobileToggleBtn.addEventListener('click', () => {
      navMenu.classList.toggle('active');
      const icon = mobileToggleBtn.querySelector('i');
      if (icon) {
        if (navMenu.classList.contains('active')) {
          icon.className = 'fas fa-times';
        } else {
          icon.className = 'fas fa-bars';
        }
      }
    });

    // Close mobile nav when link clicked
    navMenu.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        const icon = mobileToggleBtn.querySelector('i');
        if (icon) icon.className = 'fas fa-bars';
      });
    });
  }

  // Handle Contact / Service Enquiry Form Submission
  const enquiryForm = document.getElementById('serviceEnquiryForm');
  if (enquiryForm) {
    enquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = enquiryForm.querySelector('button[type="submit"]');
      const originalText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

      const formData = {
        name: document.getElementById('formName').value,
        company: document.getElementById('formCompany').value,
        phone: document.getElementById('formPhone').value,
        email: document.getElementById('formEmail').value,
        location: document.getElementById('formLocation').value,
        service: document.getElementById('serviceSelect').value,
        projectType: document.getElementById('formProjectType').value,
        budget: document.getElementById('formBudget').value,
        message: document.getElementById('formMessage').value
      };

      try {
        const response = await fetch('/api/enquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData)
        });

        const result = await response.json();
        if (response.ok && result.success) {
          enquiryForm.reset();
          showConfirmationModal(result.message);
        } else {
          alert(result.error || 'Failed to submit enquiry. Please try again.');
        }
      } catch (err) {
        alert('A network error occurred. Please try again.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    });
  }

  function showConfirmationModal(msg) {
    const modalOverlay = document.getElementById('confirmationModalOverlay');
    const modalMsg = document.getElementById('confirmationMsg');
    if (modalMsg) modalMsg.textContent = msg;
    if (modalOverlay) modalOverlay.classList.add('active');
  }
});
