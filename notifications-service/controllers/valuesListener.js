const mongoose = require('mongoose');
const { sendNotification } = require('../websocket');
const { getSuperadminIds } = require('../controllers/notificationController');

const MONGO_URL = "mongodb://Iot:%40dmin2%40Iotsense@162.19.25.155:27017/smartinnov";

mongoose.connect(MONGO_URL, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('Connected to MongoDB (remote)'))
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  });

const Sensor = require('../models/sensorsModel');
const Device = require('../models/devicesModel');
const SensorTopic = require('../models/sensorTopicModel');

async function sendNotifications(device, sensorRef, sensorValue, thresholdMin, thresholdMax, isBelowMin) {
  try {
    let message;
    let actionRequired = false;
    let actionDetails = null;
    let actionStatus = null;

    if (isBelowMin) {
      message = `Alert: Sensor ${sensorRef} value ${sensorValue} is below the minimum threshold of ${thresholdMin}.`;
      actionRequired = true;
      actionDetails = device.clientsIDs ? device.clientsIDs.join(',') : ''; 
      actionStatus = 'Pending';
    } else {
      message = `Alert: Sensor ${sensorRef} value ${sensorValue} exceeds the maximum threshold of ${thresholdMax}.`;
      actionRequired = true;
      actionDetails = device.clientsIDs ? device.clientsIDs.join(',') : ''; 
      actionStatus = 'Pending';
    }

    let title = `Sensor Alert: ${sensorRef}`;
    let type = 'alert';
    let timestamp = new Date().toISOString();
    let read = false;

    const notificationPromises = [];

    const clientIds = device.clientsIDs || [];
    if (clientIds.length) {
      console.log(`Preparing to send notification to clients: ${clientIds}`);
      notificationPromises.push(
        sendNotification('enduser', clientIds, message, type, timestamp, title, read)
      );
    } else {
      console.log('No clients to notify.');
    }

    const adminIds = [device.adminID];
    const superadminIds = await getSuperadminIds();
    const actionableIds = [...adminIds, ...superadminIds];

    if (actionableIds.length) {
      console.log(`Preparing to send actionable notification to admins and superadmins: ${actionableIds}`);
      notificationPromises.push(
        sendNotification(
          'admin', 
          actionableIds,
          message,
          type,
          timestamp,
          title,
          read,
          actionRequired,
          actionDetails,  
          actionStatus
        )
      );
    } else {
      console.log('No admins or superadmins to notify.');
    }

    await Promise.all(notificationPromises);
    console.log('All notifications sent successfully.');

  } catch (error) {
    console.error('Error sending notifications:', error);
  }
}

async function checkAllDevices() {
  try {
    console.log("Checking all devices...");

    const devices = await Device.find().exec();
    if (devices.length === 0) {
      console.log("No devices found.");
      return;
    }

    for (const device of devices) {
      console.log(`Checking device: ${device.deviceName} with MAC address: ${device.macAddress}`);

      for (const sensorRef of device.sensors) {
        const sensorDetails = await Sensor.findOne({ sensorID: sensorRef.id }).exec();
        if (!sensorDetails) {
          console.error(`Sensor details not found for sensorID ${sensorRef.id}`);
          continue;
        }

        // Skip sensor if thresholds are null or undefined
        if (sensorDetails.thresholdMin == null || sensorDetails.thresholdMax == null) {
          console.warn(`Skipping sensor ${sensorRef.ref} as its thresholds are null or undefined.`);
          continue;
        }

        const latestSensorData = await SensorTopic.findOne({ 'payload.MAC': device.macAddress }).sort({ timestamp: -1 }).exec();

        if (!latestSensorData) {
          console.warn(`No sensor data found for device ${device.deviceName}`);
          continue;
        }

        let payloadObject;
        if (latestSensorData.payload instanceof Map) {
          payloadObject = Object.fromEntries(latestSensorData.payload.entries());
        } else {
          payloadObject = latestSensorData.payload.toObject ? latestSensorData.payload.toObject() : latestSensorData.payload;
        }

        console.log(`Payload for device ${device.deviceName}:`, payloadObject);
        const payloadKeys = Object.keys(payloadObject);
        console.log(`Keys in payload for device ${device.deviceName}:`, payloadKeys);

        const sensorValue = payloadObject[sensorRef.ref];
        console.log(`Attempting to access sensor value using key '${sensorRef.ref}':`, sensorValue);

        if (sensorValue === undefined) {
          console.warn(`Sensor value for ${sensorRef.ref} is undefined. Please check the payload keys and the sensor reference.`);
        } else {
          if (sensorValue < sensorDetails.thresholdMin) {
            console.log(`Alert: ${sensorRef.ref} value ${sensorValue} is below the minimum threshold (${sensorDetails.thresholdMin}) for device ${device.deviceName}`);
            await sendNotifications(device, sensorRef.ref, sensorValue, sensorDetails.thresholdMin, sensorDetails.thresholdMax, true);
          } else if (sensorValue > sensorDetails.thresholdMax) {
            console.log(`Alert: ${sensorRef.ref} value ${sensorValue} exceeds the maximum threshold (${sensorDetails.thresholdMax}) for device ${device.deviceName}`);
            await sendNotifications(device, sensorRef.ref, sensorValue, sensorDetails.thresholdMin, sensorDetails.thresholdMax, false);
          } else {
            console.log(`Sensor ${sensorRef.ref} value ${sensorValue} is within the acceptable range for device ${device.deviceName}`);
          }
        }
      }
    }
  } catch (error) {
    console.error('Error checking devices:', error);
  }
}

setInterval(checkAllDevices, 10000);

module.exports = checkAllDevices;
