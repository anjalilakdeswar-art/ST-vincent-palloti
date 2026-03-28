const router = require('express').Router();
const axios = require('axios');
const authenticate = require('../middleware/authenticate');

const setuHeaders = () => ({
  'x-client-id': process.env.SETU_CLIENT_ID,
  'x-client-secret': process.env.SETU_CLIENT_SECRET,
  'Content-Type': 'application/json'
});

router.post('/create', authenticate, async (req, res) => {
  try {
    const response = await axios.post(
      `${process.env.SETU_BASE_URL}/api/digilocker`,
      { redirectUrl: req.body.redirectUrl },
      { headers: setuHeaders() }
    );
    res.json({ id: response.data.id, url: response.data.url });
  } catch (e) {
    console.error('DigiLocker create error:', e.response?.data || e.message);
    res.status(500).json({ error: 'Could not connect to DigiLocker. Please fill details manually.' });
  }
});

router.get('/status/:id', authenticate, async (req, res) => {
  try {
    const response = await axios.get(
      `${process.env.SETU_BASE_URL}/api/digilocker/${req.params.id}`,
      { headers: setuHeaders() }
    );
    res.json({ status: response.data.status, details: response.data.digilockerUserDetails });
  } catch (e) {
    res.status(500).json({ error: 'Status check failed' });
  }
});

router.post('/fetch', authenticate, async (req, res) => {
  try {
    const aadhaarRes = await axios.post(
      `${process.env.SETU_BASE_URL}/api/digilocker/${req.body.id}/aadhaar`,
      {},
      { headers: setuHeaders() }
    );
    const data = aadhaarRes.data;
    const dob = new Date(data.dob);
    const age = isNaN(dob) ? null : Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    res.json({
      name: data.name || '',
      age: age,
      gender: data.gender === 'M' ? 'male' : data.gender === 'F' ? 'female' : 'other',
      state: data.address?.state || '',
      district: data.address?.district || '',
      pincode: data.address?.pincode || '',
      aadhaar_masked: data.maskedAadhaarNumber || ''
    });
  } catch (e) {
    console.error('DigiLocker fetch error:', e.response?.data || e.message);
    res.status(500).json({ error: 'Could not fetch data from DigiLocker. Please fill details manually.' });
  }
});

module.exports = router;
