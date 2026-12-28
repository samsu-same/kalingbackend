const mongoose = require('mongoose');
const { Schema } = mongoose;


const userSchema = new mongoose.Schema({
  name: { type: String, required: true, },
  email: { type: String, required: true, unique: true },
  phone: { type: String, required: true },
  password: { type: String, required: true },
  role: { type: String, required: true, default:'user' },
  addresses: { type: [Schema.Types.Mixed] }, 
  resetPasswordToken: {type: String, default:''},
   isBlocked: { type: Boolean, default: false },
   isDeleted: {type: Boolean,default: false}
},{timestamps: true});


const User = mongoose.model('User', userSchema);

module.exports = User 



