const express = require('express');
const router = express.Router();
const sensorTopicController = require('../controllers/sensorsTopicController');

router.get('/latest/:macAddress', sensorTopicController.getLatestSensorTopicByMacAddress);
router.get('/latest20/:macAddress', sensorTopicController.getLatest20SensorTopicsByMacAddress);
router.get('/last24H/:macAddress', sensorTopicController.getSensorTopicsByMacAddressLast24h); 
router.get('/:macAddress', sensorTopicController.getSensorTopicsByMacAddress);
router.get('/', sensorTopicController.getAllSensorTopics);

module.exports = router;
