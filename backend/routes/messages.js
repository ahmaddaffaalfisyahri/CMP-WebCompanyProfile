const express = require('express');
const router = express.Router();
const messagesController = require('../controllers/messagesController');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, messagesController.getAll);
router.get('/unread-count', requireAuth, messagesController.getUnreadCount);
router.get('/history', requireAuth, messagesController.getHistory);
router.post('/', messagesController.create);
router.post('/:id/reply', requireAuth, messagesController.queueReply);
router.put('/:id/status', requireAuth, messagesController.updateStatus);
router.put('/:id/archive', requireAuth, messagesController.archive);
router.delete('/:id', requireAuth, messagesController.archive);

module.exports = router;
