const Volunteer = require('../models/Volunteer');
const NGO = require('../models/NGO');
const { validationResult } = require('express-validator');

/**
 * @desc    Create a new volunteer
 * @route   POST /api/volunteers
 * @access  Private (NGO only)
 */
exports.createVolunteer = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      message: 'Validation failed',
      errors: errors.array() 
    });
  }

  try {
    // Get NGO ID from authenticated user
    const ngoId = req.ngo.id;

    // Check if NGO exists
    const ngo = await NGO.findById(ngoId);
    if (!ngo) {
      return res.status(404).json({ 
        success: false,
        message: 'NGO not found' 
      });
    }

    // Check if volunteer with same email already exists
    const existingVolunteer = await Volunteer.findOne({ email: req.body.email });
    if (existingVolunteer) {
      return res.status(400).json({ 
        success: false,
        message: 'A volunteer with this email is already registered' 
      });
    }

    // Parse JSON fields from FormData
    let volunteerData = {
      ngo: ngoId,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      email: req.body.email,
      phone: req.body.phone,
      dateOfBirth: req.body.dateOfBirth,
      gender: req.body.gender,
      address: req.body.address,
      city: req.body.city,
      state: req.body.state,
      pincode: req.body.pincode,
      experience: req.body.experience,
      motivation: req.body.motivation,
      status: 'pending',
      totalHours: 0,
      rating: 0,
      lastActive: new Date(),
      projects: [],
      joinDate: new Date()
    };

    // Parse JSON fields
    if (req.body.emergencyContact) {
      try {
        volunteerData.emergencyContact = JSON.parse(req.body.emergencyContact);
      } catch (e) {
        volunteerData.emergencyContact = {
          name: '',
          relationship: '',
          phone: ''
        };
      }
    }

    if (req.body.skills) {
      try {
        volunteerData.skills = JSON.parse(req.body.skills);
      } catch (e) {
        volunteerData.skills = ['General Support'];
      }
    }

    if (req.body.interests) {
      try {
        volunteerData.interests = JSON.parse(req.body.interests);
      } catch (e) {
        volunteerData.interests = ['Community Service'];
      }
    }

    if (req.body.availability) {
      try {
        volunteerData.availability = JSON.parse(req.body.availability);
      } catch (e) {
        volunteerData.availability = {
          weekdays: false,
          weekends: false,
          evenings: false,
          flexible: false
        };
      }
    }

    // Handle profile picture
    if (req.file) {
      volunteerData.profilePicture = req.file.path;
    }

    const volunteer = new Volunteer(volunteerData);
    await volunteer.save();

    res.status(201).json({
      success: true,
      message: 'Volunteer created successfully',
      data: volunteer
    });
  } catch (err) {
    console.error('Error creating volunteer:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Get all volunteers for an NGO
 * @route   GET /api/volunteers
 * @access  Private (NGO only)
 */
exports.getNGOVolunteers = async (req, res) => {
  try {
    // Get NGO ID from authenticated user
    const ngoId = req.ngo.id;
    
    // Get NGO details to include in response
    const ngo = await NGO.findById(ngoId).select('-password');
    if (!ngo) {
      return res.status(404).json({ 
        success: false,
        message: 'NGO not found' 
      });
    }
    
    // Find all volunteers for this NGO
    const volunteers = await Volunteer.find({ ngo: ngoId })
      .sort({ createdAt: -1 })
      .populate('projects', 'title category');
    
    // Return volunteers with NGO details
    res.json({
      success: true,
      ngo: {
        id: ngo._id,
        name: ngo.name,
        email: ngo.email,
        logo: ngo.logo
      },
      volunteers,
      count: volunteers.length
    });
  } catch (err) {
    console.error('Error fetching volunteers:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Get volunteer by ID
 * @route   GET /api/volunteers/:id
 * @access  Private (NGO only)
 */
exports.getVolunteerById = async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const ngoId = req.ngo.id;
    
    console.log('getVolunteerById called with:', { volunteerId, ngoId });

    const volunteer = await Volunteer.findOne({ 
      _id: volunteerId, 
      ngo: ngoId 
    }).populate('projects', 'title category status');

    console.log('Volunteer found:', volunteer);
    
    if (!volunteer) {
      console.log('No volunteer found for ID:', volunteerId);
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }

    console.log('Sending volunteer data:', {
      id: volunteer._id,
      firstName: volunteer.firstName,
      lastName: volunteer.lastName,
      email: volunteer.email,
      hasProfilePicture: !!volunteer.profilePicture,
      skillsCount: volunteer.skills ? volunteer.skills.length : 0,
      interestsCount: volunteer.interests ? volunteer.interests.length : 0
    });

    res.json({
      success: true,
      data: volunteer
    });
  } catch (err) {
    console.error('Error fetching volunteer:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Update volunteer
 * @route   PUT /api/volunteers/:id
 * @access  Private (NGO only)
 */
exports.updateVolunteer = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      message: 'Validation failed',
      errors: errors.array() 
    });
  }

  try {
    const volunteerId = req.params.id;
    const ngoId = req.ngo.id;

    // Check if volunteer exists and belongs to this NGO
    let volunteer = await Volunteer.findOne({ 
      _id: volunteerId, 
      ngo: ngoId 
    });

    if (!volunteer) {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }

    // Check if email is being changed and if it conflicts with existing volunteer
    if (req.body.email && req.body.email !== volunteer.email) {
      const existingVolunteer = await Volunteer.findOne({ 
        email: req.body.email,
        _id: { $ne: volunteerId }
      });
      if (existingVolunteer) {
        return res.status(400).json({ 
          success: false,
          message: 'A volunteer with this email already exists' 
        });
      }
    }

    // Prepare update data
    let updateData = { ...req.body };

    // Handle profile picture update
    if (req.file) {
      updateData.profilePicture = req.file.path;
    }

    // Parse JSON fields from FormData
    if (req.body.emergencyContact) {
      try {
        updateData.emergencyContact = JSON.parse(req.body.emergencyContact);
      } catch (e) {
        console.warn('Failed to parse emergencyContact:', e.message);
        updateData.emergencyContact = volunteer.emergencyContact;
      }
    }

    if (req.body.skills) {
      try {
        updateData.skills = JSON.parse(req.body.skills);
      } catch (e) {
        console.warn('Failed to parse skills:', e.message);
        updateData.skills = volunteer.skills;
      }
    }

    if (req.body.interests) {
      try {
        updateData.interests = JSON.parse(req.body.interests);
      } catch (e) {
        console.warn('Failed to parse interests:', e.message);
        updateData.interests = volunteer.interests;
      }
    }

    if (req.body.availability) {
      try {
        updateData.availability = JSON.parse(req.body.availability);
      } catch (e) {
        console.warn('Failed to parse availability:', e.message);
        updateData.availability = volunteer.availability;
      }
    }

    // Update volunteer
    volunteer = await Volunteer.findByIdAndUpdate(
      volunteerId,
      { $set: updateData },
      { new: true, runValidators: true }
    ).populate('projects', 'title category status');

    res.json({
      success: true,
      message: 'Volunteer updated successfully',
      data: volunteer
    });
  } catch (err) {
    console.error('Error updating volunteer:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Delete volunteer
 * @route   DELETE /api/volunteers/:id
 * @access  Private (NGO only)
 */
exports.deleteVolunteer = async (req, res) => {
  try {
    const volunteerId = req.params.id;
    const ngoId = req.ngo.id;

    // Check if volunteer exists and belongs to this NGO
    const volunteer = await Volunteer.findOne({ 
      _id: volunteerId, 
      ngo: ngoId 
    });
    
    if (!volunteer) {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }

    // Check if volunteer has active projects
    if (volunteer.projects && volunteer.projects.length > 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Cannot delete volunteer with active projects. Please reassign or complete projects first.' 
      });
    }

    await Volunteer.findByIdAndDelete(volunteerId);

    res.json({
      success: true,
      message: 'Volunteer deleted successfully'
    });
  } catch (err) {
    console.error('Error deleting volunteer:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Update volunteer status
 * @route   PATCH /api/volunteers/:id/status
 * @access  Private (NGO only)
 */
exports.updateVolunteerStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const volunteerId = req.params.id;
    const ngoId = req.ngo.id;

    // Validate status
    if (!['pending', 'active', 'inactive'].includes(status)) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid status value. Must be pending, active, or inactive' 
      });
    }

    // Check if volunteer exists and belongs to this NGO
    const volunteer = await Volunteer.findOne({ 
      _id: volunteerId, 
      ngo: ngoId 
    });

    if (!volunteer) {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }

    // Update status
    volunteer.status = status;
    if (status === 'active') {
      volunteer.lastActive = Date.now();
    }
    await volunteer.save();

    res.json({
      success: true,
      message: `Volunteer status updated to ${status}`,
      data: volunteer
    });
  } catch (err) {
    console.error('Error updating volunteer status:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Search volunteers
 * @route   GET /api/volunteers/search
 * @access  Private (NGO only)
 */
exports.searchVolunteers = async (req, res) => {
  try {
    const { q, status, skills, location } = req.query;
    const ngoId = req.ngo.id;

    // Build search query
    let query = { ngo: ngoId };

    // Text search
    if (q) {
      query.$or = [
        { firstName: { $regex: q, $options: 'i' } },
        { lastName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { city: { $regex: q, $options: 'i' } },
        { state: { $regex: q, $options: 'i' } }
      ];
    }

    // Status filter
    if (status && ['pending', 'active', 'inactive'].includes(status)) {
      query.status = status;
    }

    // Skills filter
    if (skills) {
      query.skills = { $in: skills.split(',').map(s => s.trim()) };
    }

    // Location filter
    if (location) {
      query.$or = [
        { city: { $regex: location, $options: 'i' } },
        { state: { $regex: location, $options: 'i' } }
      ];
    }

    const volunteers = await Volunteer.find(query)
      .sort({ createdAt: -1 })
      .populate('projects', 'title category');

    res.json({
      success: true,
      data: volunteers,
      count: volunteers.length
    });
  } catch (err) {
    console.error('Error searching volunteers:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Get volunteer statistics
 * @route   GET /api/volunteers/stats
 * @access  Private (NGO only)
 */
exports.getVolunteerStats = async (req, res) => {
  try {
    const ngoId = req.ngo.id;

    const stats = await Volunteer.aggregate([
      { $match: { ngo: ngoId } },
      {
        $group: {
          _id: null,
          totalVolunteers: { $sum: 1 },
          activeVolunteers: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          pendingVolunteers: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
          },
          inactiveVolunteers: {
            $sum: { $cond: [{ $eq: ['$status', 'inactive'] }, 1, 0] }
          },
          totalHours: { $sum: '$totalHours' },
          avgRating: { $avg: '$rating' }
        }
      }
    ]);

    // Get top skills
    const topSkills = await Volunteer.aggregate([
      { $match: { ngo: ngoId } },
      { $unwind: '$skills' },
      {
        $group: {
          _id: '$skills',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Get recent volunteers
    const recentVolunteers = await Volunteer.find({ ngo: ngoId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('firstName lastName status joinDate');

    const result = {
      success: true,
      data: {
        ...stats[0],
        topSkills,
        recentVolunteers
      }
    };

    res.json(result);
  } catch (err) {
    console.error('Error fetching volunteer stats:', err.message);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};

/**
 * @desc    Get volunteer ID card data with comprehensive details
 * @route   GET /api/volunteers/:id/id-card
 * @access  Private (NGO only)
 */
exports.getVolunteerIdCardData = async (req, res) => {
  try {
    const { id } = req.params;
    const ngoId = req.ngo.id; // Get NGO ID from authenticated request
    
    console.log('getVolunteerIdCardData called with:', { id, ngoId });
    
    // Find volunteer with all details and ensure it belongs to the authenticated NGO
    const volunteer = await Volunteer.findOne({ 
      _id: id, 
      ngo: ngoId 
    })
      .select('firstName lastName name email phone dateOfBirth gender bloodGroup address city state country pincode postalCode skills experience education occupation emergencyContact joinDate status profilePicture createdAt updatedAt ngo')
      .lean();
    
    if (!volunteer) {
      console.log('Volunteer not found for ID:', id);
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }
    
    // Find NGO details
    const ngo = await NGO.findById(ngoId)
      .select('name logo address city state country phone email website description registrationNumber')
      .lean();
    
    if (!ngo) {
      console.log('NGO not found for ID:', ngoId);
      return res.status(404).json({ 
        success: false,
        message: 'NGO not found' 
      });
    }
    
    // Calculate age
    let age = null;
    if (volunteer.dateOfBirth) {
      const today = new Date();
      const birthDate = new Date(volunteer.dateOfBirth);
      age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
    }
    
    // Calculate years of service
    let yearsOfService = null;
    if (volunteer.joinDate) {
      const today = new Date();
      const joinDate = new Date(volunteer.joinDate);
      yearsOfService = today.getFullYear() - joinDate.getFullYear();
      const monthDiff = today.getMonth() - joinDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < joinDate.getDate())) {
        yearsOfService--;
      }
    }
    
    // Format dates
    const formatDate = (date) => {
      if (!date) return null;
      return new Date(date).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short', 
        day: 'numeric' 
      });
    };
    
    // Prepare comprehensive volunteer data
    const volunteerData = {
      ...volunteer,
      age,
      yearsOfService,
      formattedJoinDate: formatDate(volunteer.joinDate),
      formattedDateOfBirth: formatDate(volunteer.dateOfBirth),
      formattedCreatedAt: formatDate(volunteer.createdAt),
      // Ensure all fields have fallbacks
      name: volunteer.name || `${volunteer.firstName || ''} ${volunteer.lastName || ''}`.trim() || 'N/A',
      email: volunteer.email || 'N/A',
      phone: volunteer.phone || 'N/A',
      address: volunteer.address || 'N/A',
      city: volunteer.city || 'N/A',
      state: volunteer.state || 'N/A',
      country: volunteer.country || 'N/A',
      postalCode: volunteer.postalCode || volunteer.pincode || 'N/A',
      bloodGroup: volunteer.bloodGroup || 'N/A',
      gender: volunteer.gender || 'N/A',
      occupation: volunteer.occupation || 'N/A',
      skills: Array.isArray(volunteer.skills) ? volunteer.skills : [],
      experience: volunteer.experience || 'N/A',
      education: volunteer.education || 'N/A',
      emergencyContact: volunteer.emergencyContact || 'N/A',
      status: volunteer.status || 'Active'
    };
    
    // Prepare comprehensive NGO data
    const ngoData = {
      ...ngo,
      logo: ngo.logo || null,
      name: ngo.name || 'N/A',
      address: ngo.address || 'N/A',
      city: ngo.city || 'N/A',
      state: ngo.state || 'N/A',
      country: ngo.country || 'N/A',
      phone: ngo.phone || 'N/A',
      email: ngo.email || 'N/A',
      website: ngo.website || 'N/A',
      description: ngo.description || 'N/A',
      registrationNumber: ngo.registrationNumber || 'N/A'
    };
    
    console.log('Sending ID card data:', {
      volunteerId: volunteer._id,
      volunteerName: volunteerData.name,
      ngoName: ngoData.name
    });
    
    res.json({
      success: true,
      data: {
        volunteer: volunteerData,
        ngo: ngoData
      }
    });
    
  } catch (error) {
    console.error('Error fetching volunteer ID card data:', error);
    res.status(500).json({ 
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

/**
 * @desc    Verify volunteer (public endpoint)
 * @route   GET /api/volunteers/:id/verify
 * @access  Public
 */
exports.verifyVolunteer = async (req, res) => {
  try {
    const volunteerId = req.params.id;
    
    // Get volunteer with NGO details
    const volunteer = await Volunteer.findById(volunteerId).populate('ngo', '-password');
    
    if (!volunteer) {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }

    // Check if volunteer is active
    if (volunteer.status !== 'active') {
      return res.status(200).json({ 
        success: true,
        data: {
          volunteer: {
            _id: volunteer._id,
            firstName: volunteer.firstName,
            lastName: volunteer.lastName,
            status: volunteer.status,
            message: 'Volunteer is not currently active'
          },
          ngo: volunteer.ngo
        },
        warning: 'Volunteer is not currently active'
      });
    }

    // Prepare verification data
    const verificationData = {
      volunteer: {
        _id: volunteer._id,
        firstName: volunteer.firstName,
        lastName: volunteer.lastName,
        email: volunteer.email,
        phone: volunteer.phone,
        dateOfBirth: volunteer.dateOfBirth,
        gender: volunteer.gender,
        address: volunteer.address,
        city: volunteer.city,
        state: volunteer.state,
        pincode: volunteer.pincode,
        emergencyContact: volunteer.emergencyContact,
        skills: volunteer.skills,
        interests: volunteer.interests,
        experience: volunteer.experience,
        motivation: volunteer.motivation,
        profilePicture: volunteer.profilePicture,
        status: volunteer.status,
        totalHours: volunteer.totalHours,
        rating: volunteer.rating,
        lastActive: volunteer.lastActive,
        projects: volunteer.projects,
        joinDate: volunteer.joinDate
      },
      ngo: volunteer.ngo
    };

    res.json({
      success: true,
      data: verificationData,
      message: 'Volunteer verified successfully'
    });
  } catch (err) {
    console.error('Error verifying volunteer:', err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ 
        success: false,
        message: 'Volunteer not found' 
      });
    }
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: err.message 
    });
  }
};
