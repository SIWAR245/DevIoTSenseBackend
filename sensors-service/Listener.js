const mongoose = require('mongoose');
const axios = require('axios');

let lastProcessedId = null;

const DEVICE_SERVICE_URL = 'http://162.19.25.155:4002/devices/by-mac'; 

async function pollSensorTopics() {
  try {
    const query = lastProcessedId ? { _id: { $gt: lastProcessedId } } : {};
    const sensorTopics = await mongoose.connection.db.collection('sensortopics')
      .find(query)
      .toArray();

    if (sensorTopics.length > 0) {
      sensorTopics.forEach(async (topic) => {

        if (topic.payload && topic.payload.MAC) {
          console.log('New sensor topic MAC address:', topic.payload.MAC);

          try {
            const response = await axios.get(`${DEVICE_SERVICE_URL}/${topic.payload.MAC}`);
            const device = response.data;

            console.log('Fetched device:', device);

            if (device.frequency) {
              console.log('Device frequency:', device.frequency);
            } else {
              console.log('Frequency not found in device:', device);
            }
          } catch (error) {
            console.error('Error fetching device by MAC address:', error.message);
          }
        } else {
          console.log('MAC address not found in document:', topic);
        }

        lastProcessedId = topic._id;  
      });
    }
  } catch (error) {
    console.error('Error polling sensor topics:', error);
  }
}

module.exports = {
  pollSensorTopics
};
