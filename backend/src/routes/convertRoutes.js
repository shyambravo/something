const express = require('express');
const { upload } = require('../middleware/upload');
const { handleConvertImage } = require('../controllers/convertController');

const router = express.Router();

router.post('/convert-image', upload.single('image'), handleConvertImage);

module.exports = router;


