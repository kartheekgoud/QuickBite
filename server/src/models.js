import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const ref = n => ({
  type: Schema.Types.ObjectId,
  ref: n
});

export const User = model('User', new Schema({
  phone: {
    type: String,
    unique: true,
    sparse: true
  },
  name: String,
  email: {
    type: String,
    lowercase: true,
    trim: true
  },
  role: {
    type: String,
    default: 'customer'
  },
  onDuty: {
    type: Boolean,
    default: false
  },
  addresses: [{
    label: String,
    line: String,
    lat: Number,
    lng: Number
  }]
}, { timestamps: true }));

export const EmailOtp = model('EmailOtp', new Schema({
  email: {
    type: String,
    required: true,
    unique: true
  },
  otpHash: {
    type: String,
    required: true
  },
  expiresAt: {
    type: Date,
    required: true
  }
}, { timestamps: true }));

export const Restaurant = model('Restaurant', new Schema({
  name: String,
  cuisine: String,
  image: String,
  rating: Number,
  ratingCount: { type: Number, default: 0 },
  etaMin: Number,
  deliveryFee: { type: Number, default: 30 },
  veg: Boolean,
  owner: ref('User'),
  lat: Number,
  lng: Number
}));

export const MenuItem = model('MenuItem', new Schema({
  restaurant: ref('Restaurant'),
  name: String,
  category: String,
  price: Number,
  image: String,
  veg: Boolean,
  rating: Number
}));

export const Order = model('Order', new Schema({
  customer: ref('User'),
  restaurant: ref('Restaurant'),
  restaurantOwner: ref('User'),
  partner: ref('User'),
  items: [{
    item: ref('MenuItem'),
    name: String,
    price: Number,
    qty: Number
  }],
  total: Number,
  address: {
    line: String,
    lat: Number,
    lng: Number
  },
  status: {
    type: String,
    default: 'pending_payment'
  },
  payment: {
    razorpayOrderId: String,
    paymentId: String,
    paid: Boolean,
    refunded: Boolean
  },
  partnerLocation: {
    lat: Number,
    lng: Number,
    at: Date
  },
  rating: Number
}, { timestamps: true }));