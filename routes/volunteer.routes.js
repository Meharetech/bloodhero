const express = require('express');
const router = express.Router();
const { check } = require('express-validator');
const multer = require('multer');
const path = require('path');
const volunteerController = require('../controllers/volunteer.controller');
const ngoAuth = require('../middleware/ngoAuth');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/volunteers/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// All routes require NGO authentication
router.use(ngoAuth);

/**
 * @route   POST /api/volunteers
 * @desc    Create a new volunteer
 * @access  Private (NGO only)
 */
router.post(
  '/',
  upload.single('profilePicture'),
  [
    check('firstName', 'First name is required').not().isEmpty(),
    check('lastName', 'Last name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('phone', 'Phone number is required').not().isEmpty(),
    check('skills', 'At least one skill is required').not().isEmpty(),
    check('interests', 'At least one interest is required').not().isEmpty()
  ],
  volunteerController.createVolunteer
);

/**
 * @route   GET /api/volunteers
 * @desc    Get all volunteers for an NGO
 * @access  Private (NGO only)
 */
router.get('/', volunteerController.getNGOVolunteers);

/**
 * @route   GET /api/volunteers/search
 * @desc    Search volunteers
 * @access  Private (NGO only)
 */
router.get('/search', volunteerController.searchVolunteers);

/**
 * @route   GET /api/volunteers/stats
 * @desc    Get volunteer statistics
 * @access  Private (NGO only)
 */
router.get('/stats', volunteerController.getVolunteerStats);

/**
 * @route   GET /api/volunteers/:id/id-card
 * @desc    Get volunteer ID card data (volunteer + NGO info)
 * @access  Private (NGO only)
 */
router.get('/:id/id-card', volunteerController.getVolunteerIdCardData);

/**
 * @route   GET /api/volunteers/:id/verify
 * @desc    Verify volunteer (public endpoint for QR code)
 * @access  Public
 */
router.get('/:id/verify', volunteerController.verifyVolunteer);

/**
 * @route   GET /api/volunteers/:id
 * @desc    Get volunteer by ID
 * @access  Private (NGO only)
 */
router.get('/:id', volunteerController.getVolunteerById);

/**
 * @route   PUT /api/volunteers/:id
 * @desc    Update volunteer
 * @access  Private (NGO only)
 */
router.put(
  '/:id',
  upload.single('profilePicture'),
  [
    check('firstName', 'First name is required').not().isEmpty(),
    check('lastName', 'Last name is required').not().isEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('phone', 'Phone number is required').not().isEmpty()
  ],
  volunteerController.updateVolunteer
);

/**
 * @route   PATCH /api/volunteers/:id/status
 * @desc    Update volunteer status
 * @access  Private (NGO only)
 */
router.patch(
  '/:id/status',
  [
    check('status', 'Status is required').not().isEmpty(),
    check('status', 'Status must be pending, active, or inactive').isIn(['pending', 'active', 'inactive'])
  ],
  volunteerController.updateVolunteerStatus
);

/**
 * @route   DELETE /api/volunteers/:id
 * @desc    Delete volunteer
 * @access  Private (NGO only)
 */
router.delete('/:id', volunteerController.deleteVolunteer);

module.exports = router;
