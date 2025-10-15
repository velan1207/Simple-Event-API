const express = require('express');
const router = express.Router();
const { createEvent, getEvent, listUpcoming, register, cancel, stats } = require('../controllers/events');

router.post('/', createEvent);
router.get('/upcoming', listUpcoming);
router.get('/:id', getEvent);
router.post('/:id/register', register);
router.post('/:id/cancel', cancel);
router.get('/:id/stats', stats);

module.exports = router;
