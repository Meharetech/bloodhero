const VehicleUser = require('../models/VehicleUser');
const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sendEmail } = require('../utils/email');

// @desc    Register vehicle owner
// @route   POST /api/vehicle/auth/register
// @access  Public
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { name, email, password, contactNumber, address, city, state, pincode, profileImage } = req.body;

  try {
    // Check if user already exists
    let vehicleUser = await VehicleUser.findOne({ email });
    if (vehicleUser) {
      return res.status(400).json({ message: 'Vehicle owner with this email already exists' });
    }

    // Create new vehicle user
    vehicleUser = new VehicleUser({
      name,
      email,
      password,
      contactNumber,
      address,
      city,
      state,
      pincode,
      profileImage: profileImage || ''
    });

    // Save user to database
    await vehicleUser.save();

    // Generate verification token
    const token = jwt.sign(
      { id: vehicleUser._id, role: 'vehicle-owner' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Create verification URL with robust fallback
    let frontendUrl = process.env.FRONTEND_URL;
    console.log('FRONTEND_URL from env:', process.env.FRONTEND_URL);
    console.log('NODE_ENV from env:', process.env.NODE_ENV);
    
    if (!frontendUrl) {
      // Try to determine the frontend URL based on environment
      if (process.env.NODE_ENV === 'production') {
        frontendUrl = 'https://thebloodhero.com';
      } else {
        frontendUrl = 'http://localhost:3015';
      }
    }
    console.log('Using frontend URL:', frontendUrl);
    const verificationUrl = `${frontendUrl}/vehicle/verify-email?token=${token}`;
    console.log('Generated verification URL:', verificationUrl);

    // Send email verification
    try {
      const emailSubject = 'Blood Hero - Verify Your Vehicle Owner Account';
      const emailHtml = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Blood Hero - Email Verification</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #dc3545, #c82333); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; background-color: #dc3545; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
            .button:hover { background-color: #c82333; }
            .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 14px; }
            .link { word-break: break-all; background: #e9ecef; padding: 10px; border-radius: 5px; margin: 15px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🚗 Blood Hero</h1>
              <p>Emergency Transportation Network</p>
            </div>
            <div class="content">
              <h2>Welcome to Blood Hero!</h2>
              <p>Hello <strong>${vehicleUser.name}</strong>,</p>
              <p>Thank you for registering as a vehicle owner with our platform. You're now part of our emergency transportation network that helps save lives!</p>
              
              <p><strong>Please verify your email address by clicking the button below:</strong></p>
              
              <div style="text-align: center;">
                <a href="${verificationUrl}" class="button">✅ Verify Email Address</a>
              </div>
              
              <p><strong>If the button doesn't work, please copy and paste this link into your browser:</strong></p>
              <div class="link">${verificationUrl}</div>
              
              <p><strong>Important:</strong></p>
              <ul>
                <li>This verification link will expire in 24 hours</li>
                <li>Please verify your email to activate your account</li>
                <li>After verification, you can login and start helping with emergency transportation</li>
              </ul>
              
              <p>Thank you for joining our mission to save lives through emergency blood transportation!</p>
              
              <p>Best regards,<br><strong>The Blood Hero Team</strong></p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply to this message.</p>
              <p>© 2024 Blood Hero. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      
      await sendEmail(email, emailSubject, emailHtml);
    } catch (err) {
      console.error('Email sending error:', err);
      // Continue with registration even if email fails
    }

    // Create and return JWT token
    const authToken = vehicleUser.getSignedJwtToken();

    res.status(201).json({
      success: true,
      token: authToken,
      user: {
        id: vehicleUser._id,
        name: vehicleUser.name,
        email: vehicleUser.email,
        role: vehicleUser.role,
        isVerified: vehicleUser.isVerified
      },
      message: 'Registration successful! Please check your email to verify your account.'
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc    Login vehicle owner
// @route   POST /api/vehicle/auth/login
// @access  Public
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { email, password } = req.body;

  try {
    // Check if user exists
    const vehicleUser = await VehicleUser.findOne({ email }).select('+password');
    if (!vehicleUser) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await vehicleUser.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create and return JWT token
    const token = vehicleUser.getSignedJwtToken();

    res.json({
      success: true,
      token,
      user: {
        id: vehicleUser._id,
        name: vehicleUser.name,
        email: vehicleUser.email,
        role: vehicleUser.role,
        isVerified: vehicleUser.isVerified
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc    Get current vehicle owner profile
// @route   GET /api/vehicle/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const vehicleUser = await VehicleUser.findById(req.user.id).populate('vehicles');
    
    if (!vehicleUser) {
      return res.status(404).json({ message: 'Vehicle owner not found' });
    }

    res.json({
      success: true,
      data: vehicleUser
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc    Verify email
// @route   GET /api/vehicle/auth/verify-email/:token
// @access  Public
exports.verifyEmail = async (req, res) => {
  const { token } = req.params;

  if (!token) {
    return res.status(400).json({ message: 'No verification token provided' });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Find user by id
    const vehicleUser = await VehicleUser.findById(decoded.id);

    if (!vehicleUser) {
      return res.status(404).json({ message: 'Vehicle owner not found' });
    }

    // Update verification status
    vehicleUser.isVerified = true;
    await vehicleUser.save();

    res.json({
      success: true,
      message: 'Email verified successfully'
    });
  } catch (err) {
    console.error('Email verification error:', err);
    res.status(400).json({ message: 'Invalid or expired token', error: err.message });
  }
};

// @desc    Update vehicle owner profile
// @route   PUT /api/vehicle/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  const { name, contactNumber, address, city, state, pincode, profileImage } = req.body;

  try {
    // Build update object
    const updateFields = {};
    if (name) updateFields.name = name;
    if (contactNumber) updateFields.contactNumber = contactNumber;
    if (address) updateFields.address = address;
    if (city) updateFields.city = city;
    if (state) updateFields.state = state;
    if (pincode) updateFields.pincode = pincode;
    if (profileImage) updateFields.profileImage = profileImage;

    // Update user
    const vehicleUser = await VehicleUser.findByIdAndUpdate(
      req.user.id,
      { $set: updateFields },
      { new: true }
    );

    if (!vehicleUser) {
      return res.status(404).json({ message: 'Vehicle owner not found' });
    }

    res.json({
      success: true,
      data: vehicleUser,
      message: 'Profile updated successfully'
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// @desc    Change password
// @route   PUT /api/vehicle/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Please provide current and new password' });
  }

  try {
    // Get user with password
    const vehicleUser = await VehicleUser.findById(req.user.id).select('+password');

    if (!vehicleUser) {
      return res.status(404).json({ message: 'Vehicle owner not found' });
    }

    // Check if current password matches
    const isMatch = await vehicleUser.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    // Update password
    vehicleUser.password = newPassword;
    await vehicleUser.save();

    res.json({
      success: true,
      message: 'Password updated successfully'
    });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
