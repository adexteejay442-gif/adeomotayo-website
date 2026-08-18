import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'adeomotayo_secret_key_2026_secure';

const DB_PATH = path.join(__dirname, 'data', 'database.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOADS_DIR));

// Helper: Read DB
function getDB() {
  try {
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading database file:', err);
    return {};
  }
}

// Helper: Save DB
function saveDB(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.error('Error writing to database file:', err);
    return false;
  }
}

// Password Hashing Helper (PBKDF2)
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 32, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, originalHash] = storedHash.split(':');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 32, 'sha256').toString('hex');
  return hash === originalHash;
}

// Auth Middleware
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access denied. Token missing.' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token.' });
    req.user = user;
    next();
  });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});
const upload = multer({ storage });

// ==========================================
// PUBLIC API ENDPOINTS
// ==========================================

// Get Public Content
app.get('/api/content', (req, res) => {
  const db = getDB();
  // Filter out unpublished services, faqs, projects for public view
  const publicData = {
    settings: db.settings || {},
    hero: db.hero || {},
    aboutIntro: db.aboutIntro || {},
    services: (db.services || []).filter(s => s.published).sort((a,b) => a.order - b.order),
    featuredServices: db.featuredServices || [],
    whyChooseUs: db.whyChooseUs || [],
    howWeWork: db.howWeWork || [],
    projects: (db.projects || []).filter(p => p.published),
    divisions: db.divisions || {},
    faqs: (db.faqs || []).filter(f => f.published),
    testimonials: (db.testimonials || []).filter(t => t.published)
  };
  res.json(publicData);
});

// Submit Enquiry
app.post('/api/enquiries', (req, res) => {
  const { name, company, phone, email, location, service, projectType, budget, message } = req.body;
  if (!name || !email || !service || !message) {
    return res.status(400).json({ error: 'Please complete all required fields.' });
  }

  const db = getDB();
  if (!db.enquiries) db.enquiries = [];

  const newEnquiry = {
    id: 'enq-' + Date.now(),
    name,
    company: company || 'N/A',
    phone: phone || 'N/A',
    email,
    location: location || 'N/A',
    service,
    projectType: projectType || 'General Enquiry',
    budget: budget || 'Not Specified',
    message,
    date: new Date().toISOString(),
    read: false
  };

  db.enquiries.unshift(newEnquiry);
  saveDB(db);

  res.json({
    success: true,
    message: 'Thank you for contacting Adeomotayo Limited. We have received your request and will get back to you as soon as possible.'
  });
});

// ==========================================
// ADMIN AUTHENTICATION ENDPOINTS
// ==========================================

// Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const db = getDB();
  const admin = db.admin || {};

  if (username !== admin.username || !verifyPassword(password, admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }

  const token = jwt.sign({ username: admin.username, name: admin.name }, JWT_SECRET, { expiresIn: '12h' });

  res.json({
    success: true,
    token,
    mustChangePassword: !!admin.mustChangePassword,
    user: {
      username: admin.username,
      name: admin.name,
      email: admin.email
    }
  });
});

// Change Password
app.post('/api/auth/change-password', authenticateToken, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 5) {
    return res.status(400).json({ error: 'New password must be at least 5 characters long.' });
  }

  const db = getDB();
  if (!verifyPassword(currentPassword, db.admin.passwordHash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  db.admin.passwordHash = hashPassword(newPassword);
  db.admin.mustChangePassword = false;
  saveDB(db);

  res.json({ success: true, message: 'Password changed successfully.' });
});

// Verify Token
app.get('/api/auth/verify', authenticateToken, (req, res) => {
  const db = getDB();
  res.json({
    valid: true,
    mustChangePassword: !!db.admin.mustChangePassword,
    user: {
      username: db.admin.username,
      name: db.admin.name,
      email: db.admin.email
    }
  });
});

// Update Profile
app.put('/api/auth/profile', authenticateToken, (req, res) => {
  const { username, name, email } = req.body;
  const db = getDB();
  if (username) db.admin.username = username;
  if (name) db.admin.name = name;
  if (email) db.admin.email = email;

  saveDB(db);
  res.json({ success: true, message: 'Admin profile updated successfully.' });
});

// ==========================================
// ADMIN DASHBOARD & CMS ENDPOINTS
// ==========================================

// Dashboard Overview Metrics
app.get('/api/admin/overview', authenticateToken, (req, res) => {
  const db = getDB();
  res.json({
    servicesCount: (db.services || []).length,
    projectsCount: (db.projects || []).length,
    messagesCount: (db.enquiries || []).length,
    unreadMessagesCount: (db.enquiries || []).filter(e => !e.read).length,
    testimonialsCount: (db.testimonials || []).length,
    siteStatus: db.settings?.siteStatus || 'online',
    recentEnquiries: (db.enquiries || []).slice(0, 5)
  });
});

// Homepage Settings
app.put('/api/admin/homepage', authenticateToken, (req, res) => {
  const { hero, aboutIntro } = req.body;
  const db = getDB();
  if (hero) db.hero = { ...db.hero, ...hero };
  if (aboutIntro) db.aboutIntro = { ...db.aboutIntro, ...aboutIntro };
  saveDB(db);
  res.json({ success: true, message: 'Homepage content updated successfully.' });
});

// Agricultural Services CRUD
app.get('/api/admin/services', authenticateToken, (req, res) => {
  const db = getDB();
  res.json(db.services || []);
});

app.post('/api/admin/services', authenticateToken, (req, res) => {
  const { name, category, shortDesc, fullDesc, image, icon, published, order } = req.body;
  if (!name || !shortDesc) return res.status(400).json({ error: 'Service name and short description are required.' });

  const db = getDB();
  const newService = {
    id: 'serv-' + Date.now(),
    name,
    category: category || 'General Agriculture',
    shortDesc,
    fullDesc: fullDesc || shortDesc,
    image: image || '/assets/farm_management.jpg',
    icon: icon || 'sprout',
    published: published !== undefined ? published : true,
    order: order || (db.services?.length || 0) + 1
  };

  db.services = db.services || [];
  db.services.push(newService);
  saveDB(db);

  res.json({ success: true, message: 'Agricultural service added successfully.', service: newService });
});

app.put('/api/admin/services/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const index = (db.services || []).findIndex(s => s.id === id);
  if (index === -1) return res.status(404).json({ error: 'Service not found.' });

  db.services[index] = { ...db.services[index], ...req.body };
  saveDB(db);
  res.json({ success: true, message: 'Agricultural service updated successfully.', service: db.services[index] });
});

app.delete('/api/admin/services/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.services = (db.services || []).filter(s => s.id !== id);
  saveDB(db);
  res.json({ success: true, message: 'Agricultural service deleted successfully.' });
});

// Projects CRUD
app.get('/api/admin/projects', authenticateToken, (req, res) => {
  const db = getDB();
  res.json(db.projects || []);
});

app.post('/api/admin/projects', authenticateToken, (req, res) => {
  const { title, location, category, date, services, description, image, published } = req.body;
  if (!title || !category) return res.status(400).json({ error: 'Project title and category are required.' });

  const db = getDB();
  const newProject = {
    id: 'proj-' + Date.now(),
    title,
    location: location || 'Nigeria',
    category,
    date: date || new Date().toISOString().split('T')[0],
    services: services || category,
    description: description || '',
    image: image || '/assets/crop_production.jpg',
    published: published !== undefined ? published : true
  };

  db.projects = db.projects || [];
  db.projects.push(newProject);
  saveDB(db);

  res.json({ success: true, message: 'Project added successfully.', project: newProject });
});

app.put('/api/admin/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const index = (db.projects || []).findIndex(p => p.id === id);
  if (index === -1) return res.status(404).json({ error: 'Project not found.' });

  db.projects[index] = { ...db.projects[index], ...req.body };
  saveDB(db);
  res.json({ success: true, message: 'Project updated successfully.', project: db.projects[index] });
});

app.delete('/api/admin/projects/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.projects = (db.projects || []).filter(p => p.id !== id);
  saveDB(db);
  res.json({ success: true, message: 'Project deleted successfully.' });
});

// FAQs CRUD
app.get('/api/admin/faqs', authenticateToken, (req, res) => {
  const db = getDB();
  res.json(db.faqs || []);
});

app.post('/api/admin/faqs', authenticateToken, (req, res) => {
  const { question, answer, published } = req.body;
  if (!question || !answer) return res.status(400).json({ error: 'Question and answer are required.' });

  const db = getDB();
  const newFaq = {
    id: 'faq-' + Date.now(),
    question,
    answer,
    published: published !== undefined ? published : true
  };

  db.faqs = db.faqs || [];
  db.faqs.push(newFaq);
  saveDB(db);

  res.json({ success: true, message: 'FAQ added successfully.', faq: newFaq });
});

app.put('/api/admin/faqs/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const index = (db.faqs || []).findIndex(f => f.id === id);
  if (index === -1) return res.status(404).json({ error: 'FAQ not found.' });

  db.faqs[index] = { ...db.faqs[index], ...req.body };
  saveDB(db);
  res.json({ success: true, message: 'FAQ updated successfully.', faq: db.faqs[index] });
});

app.delete('/api/admin/faqs/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.faqs = (db.faqs || []).filter(f => f.id !== id);
  saveDB(db);
  res.json({ success: true, message: 'FAQ deleted successfully.' });
});

// Testimonials CRUD
app.get('/api/admin/testimonials', authenticateToken, (req, res) => {
  const db = getDB();
  res.json(db.testimonials || []);
});

app.post('/api/admin/testimonials', authenticateToken, (req, res) => {
  const { name, company, testimonial, rating, published } = req.body;
  if (!name || !testimonial) return res.status(400).json({ error: 'Name and testimonial text are required.' });

  const db = getDB();
  const newTestimonial = {
    id: 'test-' + Date.now(),
    name,
    company: company || '',
    testimonial,
    rating: rating || 5,
    published: published !== undefined ? published : true
  };

  db.testimonials = db.testimonials || [];
  db.testimonials.push(newTestimonial);
  saveDB(db);

  res.json({ success: true, message: 'Testimonial added successfully.', testimonial: newTestimonial });
});

app.put('/api/admin/testimonials/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  const index = (db.testimonials || []).findIndex(t => t.id === id);
  if (index === -1) return res.status(404).json({ error: 'Testimonial not found.' });

  db.testimonials[index] = { ...db.testimonials[index], ...req.body };
  saveDB(db);
  res.json({ success: true, message: 'Testimonial updated successfully.', testimonial: db.testimonials[index] });
});

app.delete('/api/admin/testimonials/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.testimonials = (db.testimonials || []).filter(t => t.id !== id);
  saveDB(db);
  res.json({ success: true, message: 'Testimonial deleted successfully.' });
});

// Enquiries Management
app.get('/api/admin/enquiries', authenticateToken, (req, res) => {
  const db = getDB();
  res.json(db.enquiries || []);
});

app.patch('/api/admin/enquiries/:id/read', authenticateToken, (req, res) => {
  const { id } = req.params;
  const { read } = req.body;
  const db = getDB();
  const enquiry = (db.enquiries || []).find(e => e.id === id);
  if (!enquiry) return res.status(404).json({ error: 'Enquiry not found.' });

  enquiry.read = read !== undefined ? read : true;
  saveDB(db);
  res.json({ success: true, message: 'Enquiry status updated.', enquiry });
});

app.delete('/api/admin/enquiries/:id', authenticateToken, (req, res) => {
  const { id } = req.params;
  const db = getDB();
  db.enquiries = (db.enquiries || []).filter(e => e.id !== id);
  saveDB(db);
  res.json({ success: true, message: 'Enquiry deleted successfully.' });
});

// Business Divisions Management
app.put('/api/admin/divisions', authenticateToken, (req, res) => {
  const { realEstate, printing } = req.body;
  const db = getDB();
  if (realEstate) db.divisions.realEstate = { ...db.divisions.realEstate, ...realEstate };
  if (printing) db.divisions.printing = { ...db.divisions.printing, ...printing };
  saveDB(db);
  res.json({ success: true, message: 'Business divisions updated successfully.' });
});

// Contact & Settings Management
app.put('/api/admin/settings', authenticateToken, (req, res) => {
  const db = getDB();
  db.settings = { ...db.settings, ...req.body };
  saveDB(db);
  res.json({ success: true, message: 'Website settings updated successfully.' });
});

// Media Library Management
app.post('/api/admin/media/upload', authenticateToken, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, fileUrl, filename: req.file.filename });
});

app.get('/api/admin/media', authenticateToken, (req, res) => {
  try {
    const files = fs.readdirSync(UPLOADS_DIR).map(filename => ({
      name: filename,
      url: `/uploads/${filename}`,
      size: fs.statSync(path.join(UPLOADS_DIR, filename)).size,
      mtime: fs.statSync(path.join(UPLOADS_DIR, filename)).mtime
    }));
    res.json(files);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read media uploads directory.' });
  }
});

app.delete('/api/admin/media/:filename', authenticateToken, (req, res) => {
  const { filename } = req.params;
  const filePath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    res.json({ success: true, message: 'Media file deleted.' });
  } else {
    res.status(404).json({ error: 'File not found.' });
  }
});

// Fallback route for SPA
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`Adeomotayo Limited Server running on port ${PORT}`);
  console.log(`Public Website: http://localhost:${PORT}`);
  console.log(`Admin Login:    http://localhost:${PORT}/admin.html`);
  console.log(`====================================================`);
});
