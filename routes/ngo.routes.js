const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const multer = require('multer');
const path = require('path');
const ngoController = require('../controllers/ngo.controller');
const ngoLoginController = require('../controllers/ngo.login.controller');
const ngoStatusController = require('../controllers/ngo.status.controller');
const publicAccess = require('../middleware/publicAccess');
const ngoAuth = require('../middleware/ngoAuth');

// Debug: Check if controller methods are loaded
console.log('NGO Controller methods:', Object.keys(ngoController));
console.log('NGO Login Controller methods:', Object.keys(ngoLoginController));
console.log('NGO Status Controller methods:', Object.keys(ngoStatusController));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/ngos');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profilePicture-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'));
    }
  }
});

// Test route to verify NGO routes are working
router.get('/test', (req, res) => {
  res.json({ message: 'NGO routes are working!', timestamp: new Date().toISOString() });
});

// Test profile route without auth to debug
router.get('/profile-test', (req, res) => {
  res.json({ 
    message: 'Profile test route is working!', 
    timestamp: new Date().toISOString(),
    headers: req.headers
  });
});

// @route   GET /api/ngos
// @desc    Get all NGOs
// @access  Public
router.get('/', ngoController.getAllNGOs);

// @route   GET /api/ngos/search
// @desc    Search NGOs by name
// @access  Public
router.get('/search', ngoController.searchNGOs);

// @route   GET /api/ngos/profile
// @desc    Get NGO profile (authenticated NGO)
// @access  Private - NGO only
router.get('/profile', ngoAuth, ngoController.getNGOProfile);

// @route   PUT /api/ngos/profile
// @desc    Update NGO profile (authenticated NGO)
// @access  Private - NGO only
router.put('/profile', ngoAuth, upload.single('profilePicture'), ngoController.updateNGOProfile);

// @route   POST /api/ngos
// @desc    Register a new NGO
// @access  Public - No authentication required
router.post('/', publicAccess, ngoController.registerNGO);

// @route   POST /api/ngos/login
// @desc    Login NGO and get token
// @access  Public
router.post('/login', publicAccess, ngoLoginController.loginNGO);

// @route   PUT /api/ngos/:id/status
// @desc    Update NGO status (approve/reject)
// @access  Private - Admin only
router.put('/:id/status', ngoStatusController.updateNGOStatus);

// @route   GET /api/ngos/:id
// @desc    Get NGO by ID
// @access  Public
// NOTE: This route must be LAST because it matches any string as an ID
router.get('/:id', ngoController.getNGOById);

module.exports = router;
