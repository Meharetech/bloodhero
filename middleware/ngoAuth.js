const jwt = require('jsonwebtoken');

// Use environment variable or fallback to a default secret
const JWT_SECRET = process.env.JWT_SECRET || 'bloodhero-secret-key';

module.exports = function(req, res, next) {
  console.log('=== NGO Auth middleware running ===');
  console.log('Request URL:', req.originalUrl);
  console.log('Request method:', req.method);
  console.log('Request path:', req.path);
  console.log('Request baseUrl:', req.baseUrl);
  
  // Get token from header (check both Authorization and x-auth-token)
  let token = req.header('Authorization') || req.header('x-auth-token');
  console.log('Auth header (Authorization):', req.header('Authorization'));
  console.log('Auth header (x-auth-token):', req.header('x-auth-token'));
  console.log('All headers:', req.headers);
  console.log('Request body:', req.body);
  console.log('Request query:', req.query);
  
  if (!token) {
    console.log('No authorization header found');
    return res.status(401).json({ 
      success: false,
      message: 'No token, authorization denied' 
    });
  }
  
  // Remove Bearer prefix if present
  if (token.startsWith('Bearer ')) {
    token = token.replace('Bearer ', '');
  }
  console.log('Token extracted:', token ? 'Token found' : 'No token');

  // Check if no token
  if (!token) {
    console.log('No token found after extraction');
    return res.status(401).json({ 
      success: false,
      message: 'No token, authorization denied' 
    });
  }

  // Verify token
  try {
    console.log('Verifying token with secret:', process.env.JWT_SECRET ? 'Secret exists' : 'No secret found');
    const decoded = jwt.verify(token, JWT_SECRET);
    console.log('Token verified, decoded:', decoded);
    console.log('Decoded ngo object:', decoded.ngo);
    console.log('NGO ID from token:', decoded.ngo?.id);
    
    // Check if the token is for an NGO
    if (!decoded.ngo) {
      return res.status(401).json({ 
        success: false,
        message: 'Not authorized as an NGO' 
      });
    }
    
    // Ensure ngo object has id property
    req.ngo = {
      ...decoded.ngo,
      id: decoded.ngo.id // The token structure uses 'id' not '_id'
    };
    
    console.log('NGO auth successful, ngo ID:', req.ngo.id);
    next();
  } catch (err) {
    console.error('Token verification failed:', err.message);
    res.status(401).json({ 
      success: false,
      message: 'Token is not valid',
      error: err.message 
    });
  }
};
