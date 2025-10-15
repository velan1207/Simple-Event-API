const express = require('express');
const router = express.Router();
const { createUser, listUserRegistrations } = require('../controllers/users');

router.post('/', createUser);
router.get('/:id/registrations', listUserRegistrations);

module.exports = router;
