const mongoose = require('mongoose');

let gfs; // Declare a variable to store the GridFSBucket instance

async function connectToDatabase() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/eduversity', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('Connected to MongoDB');

    // Get the GridFSBucket instance
    const db = mongoose.connection.db;
    gfs = new mongoose.mongo.GridFSBucket(db, {
      bucketName: 'uploads', // Set the bucket name to 'uploads' (you can change it if needed)
    });
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
    throw error;
  }
}

function getGFSInstance() {
  if (!gfs) {
    throw new Error('GridFSBucket instance not initialized. Call connectToDatabase first.');
  }
  return gfs;
}

module.exports = { connectToDatabase, getGFSInstance, mongoose };