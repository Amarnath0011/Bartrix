const express = require('express');
const router = express.Router();
const { getUserProfile, addSkill, removeSkill, getWallet, browseUsers } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/browse', browseUsers);
router.get('/:id', getUserProfile);
router.post('/skills', protect, addSkill);
router.delete('/skills/:skillId', protect, removeSkill);
router.get('/wallet/me', protect, getWallet);

module.exports = router;