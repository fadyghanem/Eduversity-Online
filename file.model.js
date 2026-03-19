const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  filename: String,
  contentType: String,
  fileId: mongoose.Types.ObjectId,
});

const FileModel = mongoose.model('File', fileSchema);

module.exports = FileModel;