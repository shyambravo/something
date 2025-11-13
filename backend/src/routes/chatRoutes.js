const express = require('express');
const { upload } = require('../middleware/upload');
const { handleChat } = require('../controllers/chatController');

const router = express.Router();

router.post('/chat', upload.single('image'), handleChat);

module.exports = router;


