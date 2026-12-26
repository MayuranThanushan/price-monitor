const mongoose = require('mongoose');

// Small values the server creates for itself, such as the keys that sign phone notifications.
module.exports = mongoose.model('Setting', new mongoose.Schema({ _id: String, value: mongoose.Schema.Types.Mixed }));
