const SensorTopic = require('../models/sensorTopicModel');


exports.getLatestSensorTopicByMacAddress = async (req, res) => {
    try {
        const macAddress = req.params.macAddress.toLowerCase();
        console.log('Fetching latest sensor topic for MAC:', macAddress);

        const latestSensorTopic = await SensorTopic.findOne({ 'payload.MAC': macAddress })
            .sort({ timestamp: -1 })  
            .limit(1);

        if (!latestSensorTopic) {
            console.log('No sensor topic found for MAC:', macAddress);
            return res.status(404).json({ error: 'Sensor topic not found' });
        }

        req.app.locals.io.emit('latestSensorData', latestSensorTopic.payload);

        console.log('Latest sensor topic found:', latestSensorTopic);
        res.status(200).json(latestSensorTopic);
    } catch (error) {
        console.error('Error fetching latest sensor topic by MAC:', error);
        res.status(400).json({ error: 'Failed to retrieve latest sensor topic' });
    }
};

exports.getLatest20SensorTopicsByMacAddress = async (req, res) => {
    try {
        const macAddress = req.params.macAddress.toLowerCase();
        console.log('Fetching latest 20 sensor topics for MAC:', macAddress);

        const sensorTopics = await SensorTopic.find({ 'payload.MAC': macAddress })
            .sort({ timestamp: -1 })  // Sort by timestamp in descending order
            .limit(20);  // Limit the result to the last 20 readings

        if (sensorTopics.length === 0) {
            console.log('No sensor topics found for MAC:', macAddress);
            return res.status(404).json({ error: 'Sensor topics not found' });
        }

        // Emit sensor data to all connected clients
        req.app.locals.io.emit('latest20SensorData', sensorTopics.map(topic => topic.payload));

        console.log('Fetched 20 sensor topics:', sensorTopics);
        res.status(200).json(sensorTopics);
    } catch (error) {
        console.error('Error fetching latest 20 sensor topics by MAC:', error);
        res.status(400).json({ error: 'Failed to retrieve sensor topics' });
    }
};


exports.getSensorTopicsByMacAddress = async (req, res) => {
    try {
        console.log('Received MAC:', req.params.macAddress);
        const macAddress = req.params.macAddress;

        console.log('Fetching sensor topics with MAC in payload:', macAddress);
        const sensorTopics = await SensorTopic.find({ 'payload.MAC': macAddress });

        console.log('Fetched sensor topics:', sensorTopics);
        if (sensorTopics.length === 0) {
            console.log('No sensor topics found for MAC:', macAddress);
            return res.status(404).json({ error: 'Sensor topics not found' });
        }

        // Emit sensor data to all connected clients
        req.app.locals.io.emit('sensorData', sensorTopics.map(topic => topic.payload));

        res.status(200).json(sensorTopics);
    } catch (error) {
        console.error('Error fetching sensor topics by MAC:', error);
        res.status(400).json({ error: 'Failed to retrieve sensor topics' });
    }
};

exports.getAllSensorTopics = async (req, res) => {
    try {
        console.log('Fetching all sensor topics');
        const sensorTopics = await SensorTopic.find({});

        console.log('Fetched sensor topics:', sensorTopics);
        if (sensorTopics.length === 0) {
            console.log('No sensor topics found');
            return res.status(404).json({ error: 'No sensor topics found' });
        }

        // Emit all sensor data to clients (if needed)
        req.app.locals.io.emit('allSensorData', sensorTopics.map(topic => topic.payload));

        res.status(200).json(sensorTopics);
    } catch (error) {
        console.error('Error fetching all sensor topics:', error);
        res.status(400).json({ error: 'Failed to retrieve sensor topics' });
    }
};

exports.getSensorTopicsByMacAddressLast24h = async (req, res) => {
    try {
        const macAddress = req.params.macAddress.toLowerCase();
        console.log('Fetching sensor topics for MAC:', macAddress);

        // Calculate the timestamp for 24 hours ago
        const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

        const sensorTopics = await SensorTopic.find({
            'payload.MAC': macAddress,
            timestamp: { $gte: twentyFourHoursAgo }
        })
        .sort({ timestamp: -1 }); // Sort by timestamp in descending order

        if (sensorTopics.length === 0) {
            console.log('No sensor topics found for MAC:', macAddress);
            return res.status(404).json({ error: 'No sensor topics found for the past 24 hours' });
        }

        // Emit sensor data to all connected clients
        req.app.locals.io.emit('sensorDataLast24h', sensorTopics.map(topic => topic.payload));

        console.log('Fetched sensor topics for the last 24 hours:', sensorTopics);
        res.status(200).json(sensorTopics);
    } catch (error) {
        console.error('Error fetching sensor topics for MAC in the last 24 hours:', error);
        res.status(400).json({ error: 'Failed to retrieve sensor topics' });
    }
};
