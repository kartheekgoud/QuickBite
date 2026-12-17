import { Router } from 'express';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import admin from 'firebase-admin';
import Razorpay from 'razorpay';
import {
  User,
  Restaurant,
  MenuItem,
  Order,
  EmailOtp
} from './models.js';

// ---------- Firebase ----------

console.log("Firebase Project ID loaded:", !!process.env.FIREBASE_PROJECT_ID);
console.log("Firebase Client Email loaded:", !!process.env.FIREBASE_CLIENT_EMAIL);
console.log("Firebase Private Key loaded:", !!process.env.FIREBASE_PRIVATE_KEY);

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n')
    })
  });
}

// ---------- Razorpay ----------

const razor =
  process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET
      })
    : null;

// ---------- Brevo Email API ----------

const sendBrevoEmail = async ({ to, subject, text }) => {
  if (!process.env.BREVO_API_KEY || !process.env.EMAIL_FROM) {
    throw new Error('Brevo email service is not configured');
  }

  const response = await fetch(
    'https://api.brevo.com/v3/smtp/email',
    {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        sender: {
          name: process.env.EMAIL_FROM_NAME || 'QuickBite',
          email: process.env.EMAIL_FROM
        },
        to: [{ email: to }],
        subject,
        textContent: text
      })
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Brevo API error: ${response.status} ${errorText}`);
  }
};

export const router = Router();

// ---------- Authentication ----------

const auth = (...roles) => (req, res, next) => {
  try {
    const u = jwt.verify(
      (req.headers.authorization || '').slice(7),
      process.env.JWT_SECRET
    );

    if (roles.length && !roles.includes(u.role)) {
      return res.sendStatus(403);
    }

    req.user = u;
    next();
  } catch {
    res.sendStatus(401);
  }
};

const list = k =>
  (process.env[k] || '').split(',').map(s => s.trim()).filter(Boolean);

// ---------- Customer Email OTP ----------

// Send OTP
router.post('/auth/email/send', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const name = String(req.body.name || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        error: 'Enter a valid email address'
      });
    }

    if (!name || name.length > 60) {
      return res.status(400).json({
        error: 'Enter your name'
      });
    }

    if (!process.env.BREVO_API_KEY || !process.env.EMAIL_FROM) {
      return res.status(503).json({
        error: 'Email service is not configured'
      });
    }

    const existing = await User.findOne({ email });

    if (existing && existing.role !== 'customer') {
      return res.status(403).json({
        error: 'This email belongs to another account'
      });
    }

    // Generate six-digit OTP
    const otp = crypto.randomInt(100000, 1000000).toString();

    const otpHash = crypto
      .createHash('sha256')
      .update(otp)
      .digest('hex');

    await EmailOtp.findOneAndUpdate(
      { email },
      {
        email,
        otpHash,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000)
      },
      { upsert: true, new: true }
    );

    await sendBrevoEmail({
      to: email,
      subject: 'Your QuickBite Login OTP',
      text: `Hello ${name},

Your QuickBite verification OTP is: ${otp}

This OTP expires in 5 minutes.

Do not share this OTP with anyone.

Thank you,
QuickBite Team`
    });

    res.json({
      message: 'OTP sent successfully'
    });

  } catch (error) {
    console.error('Email OTP error:', error.message);

    res.status(500).json({
      error: 'Unable to send OTP. Please try again.'
    });
  }
});

// Verify OTP
router.post('/auth/email/verify', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();
    const name = String(req.body.name || '').trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        error: 'Invalid email'
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        error: 'Enter a valid six-digit OTP'
      });
    }

    const record = await EmailOtp.findOne({ email });

    if (!record || record.expiresAt <= new Date()) {
      return res.status(400).json({
        error: 'OTP expired. Request a new OTP.'
      });
    }

    const submittedHash = crypto
      .createHash('sha256')
      .update(otp)
      .digest('hex');

    const a = Buffer.from(submittedHash);
    const b = Buffer.from(record.otpHash);

    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({
        error: 'Incorrect OTP'
      });
    }

    let user = await User.findOne({ email });

    if (user && user.role !== 'customer') {
      return res.status(403).json({
        error: 'This email belongs to another account'
      });
    }

    if (!user) {
      user = await User.create({
        email,
        name,
        role: 'customer'
      });
    }

    if (!user.name && name) {
      user.name = name;
      await user.save();
    }

    await EmailOtp.deleteOne({
      _id: record._id
    });

    const token = jwt.sign(
      {
        id: user.id,
        role: 'customer'
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      user
    });

  } catch (error) {
    console.error('Email verification error:', error.message);

    res.status(500).json({
      error: 'Verification failed'
    });
  }
});

// ---------- Existing Firebase Auth ----------
// Owner and delivery partner login remain unchanged.

router.post('/auth/firebase', async (req, res) => {
  const d = await admin.auth()
    .verifyIdToken(req.body.idToken)
    .catch(() => null);

  if (!d?.phone_number) {
    return res.status(401).json({
      error: 'Invalid OTP session'
    });
  }

  const phone = d.phone_number;

  const normalizePhone = value =>
    String(value || '').replace(/\D/g, '');

  const role = list('PARTNER_PHONES').some(
    p => normalizePhone(p) === normalizePhone(phone)
  )
    ? 'partner'
    : list('OWNER_PHONES').some(
        p => normalizePhone(p) === normalizePhone(phone)
      )
      ? 'owner'
      : 'customer';

  const user = await User.findOneAndUpdate(
    { phone },
    {
      $set: { role },
      $setOnInsert: {
        name: String(req.body.name || '').slice(0, 60)
      }
    },
    { upsert: true, new: true }
  );

  res.json({
    token: jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    ),
    user
  });
});

// ---------- Profile ----------

router.get('/me', auth(), async (req, res) =>
  res.json(await User.findById(req.user.id))
);

router.put('/me', auth(), async (req, res) =>
  res.json(
    await User.findByIdAndUpdate(
      req.user.id,
      { name: req.body.name, email: req.body.email },
      { new: true }
    )
  )
);

router.post('/me/addresses', auth(), async (req, res) => {
  const { label, line, lat, lng } = req.body;

  if (!line || typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({
      error: 'Address needs text and coordinates'
    });
  }

  res.json(
    await User.findByIdAndUpdate(
      req.user.id,
      { $push: { addresses: { label, line, lat, lng } } },
      { new: true }
    )
  );
});

router.put('/me/addresses/:aid', auth(), async (req, res) => {
  const u = await User.findById(req.user.id);
  const a = u?.addresses.id(req.params.aid);

  if (!a) return res.sendStatus(404);

  Object.assign(
    a,
    ['label', 'line', 'lat', 'lng'].reduce(
      (o, k) =>
        req.body[k] !== undefined
          ? { ...o, [k]: req.body[k] }
          : o,
      {}
    )
  );

  res.json(await u.save());
});

router.delete('/me/addresses/:aid', auth(), async (req, res) =>
  res.json(
    await User.findByIdAndUpdate(
      req.user.id,
      { $pull: { addresses: { _id: req.params.aid } } },
      { new: true }
    )
  )
);

// ---------- Browse ----------

router.get('/restaurants', auth(), async (req, res) => {
  const { q, cuisine, veg } = req.query;

  const esc = s =>
    String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const f = {
    _id: { $ne: '61bccecc84025bef317682ad' }
  };

  if (q) {
    f.$or = [
      { name: new RegExp(esc(q), 'i') },
      { cuisine: new RegExp(esc(q), 'i') }
    ];
  }

  if (cuisine && cuisine !== 'All') {
    f.cuisine = new RegExp(esc(cuisine), 'i');
  }

  if (veg === 'true') f.veg = true;

  res.json(await Restaurant.find(f).sort({ rating: -1 }));
});

// ---------- Single Restaurant ----------

router.get('/restaurants/:id', auth(), async (req, res) => {
  try {
    const r = await Restaurant.findById(req.params.id);

    if (!r) {
      return res.status(404).json({
        error: 'Restaurant not found'
      });
    }

    const menu = await MenuItem.find({
      restaurant: r._id
    });

    res.json({
      ...r.toObject(),
      menu
    });
  } catch {
    res.status(400).json({
      error: 'Invalid restaurant ID'
    });
  }
});

// ---------- Orders ----------

router.post('/orders', auth('customer'), async (req, res) => {
  if (!razor) {
    return res.status(503).json({
      error: 'Payments are not configured yet'
    });
  }

  const { restaurantId, items = [], address } = req.body;
  const r = await Restaurant.findById(restaurantId);

  if (!r || !address?.lat) {
    return res.status(400).json({
      error: 'Bad order'
    });
  }

  const menu = await MenuItem.find({
    restaurant: r._id,
    _id: { $in: items.map(i => i.id) }
  });

  const lines = items
    .map(i => {
      const m = menu.find(x => String(x._id) === i.id);

      return m && {
        item: m._id,
        name: m.name,
        price: m.price,
        qty: Math.max(1, Math.min(20, i.qty | 0))
      };
    })
    .filter(Boolean);

  if (!lines.length) {
    return res.status(400).json({
      error: 'Empty cart'
    });
  }

  const total =
    lines.reduce((s, l) => s + l.price * l.qty, 0) +
    r.deliveryFee;

  const rz = await razor.orders.create({
    amount: Math.round(total * 100),
    currency: 'INR',
    receipt: 'qb_' + Date.now()
  });

  const o = await Order.create({
    customer: req.user.id,
    restaurant: r._id,
    restaurantOwner: r.owner,
    items: lines,
    total,
    address,
    payment: { razorpayOrderId: rz.id }
  });

  res.json({
    orderId: o.id,
    rz,
    key: process.env.RAZORPAY_KEY_ID
  });
});

router.post('/orders/verify', auth('customer'), async (req, res) => {
  if (!razor) {
    return res.status(503).json({
      error: 'Payments are not configured yet'
    });
  }

  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature
  } = req.body;

  const exp = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(razorpay_order_id + '|' + razorpay_payment_id)
    .digest('hex');

  if (exp !== razorpay_signature) {
    return res.status(400).json({
      error: 'Payment signature mismatch'
    });
  }

  const o = await Order.findOneAndUpdate(
    {
      _id: orderId,
      customer: req.user.id,
      'payment.razorpayOrderId': razorpay_order_id,
      status: 'pending_payment'
    },
    {
      status: 'placed',
      'payment.paymentId': razorpay_payment_id,
      'payment.paid': true
    },
    { new: true }
  );

  if (!o) return res.sendStatus(404);

  notify(req, o);
  res.json(o);
});

router.get('/orders/mine', auth('customer'), async (req, res) =>
  res.json(
    await Order.find({
      customer: req.user.id,
      status: { $ne: 'pending_payment' }
    })
      .populate('restaurant', 'name image')
      .sort('-createdAt')
  )
);

router.get('/orders/:id', auth(), async (req, res) => {
  const o = await Order.findById(req.params.id)
    .populate('restaurant')
    .populate('partner', 'name phone');

  if (!o) return res.sendStatus(404);

  const isCustomer = String(o.customer) === req.user.id;

  const isPartner =
    String(o.partner?._id || o.partner) === req.user.id;

  const isOwner = req.user.role === 'owner' &&
    await Restaurant.exists({
      _id: o.restaurant?._id || o.restaurant,
      owner: req.user.id
    });

  if (!isCustomer && !isPartner && !isOwner) {
    return res.sendStatus(404);
  }

  res.json(o);
});

// ---------- Restaurant owner ----------

const myShop = req =>
  Restaurant.findOne({ owner: req.user.id });

const myRestaurantIds = async req => {
  const restaurants = await Restaurant.find({
    owner: req.user.id
  }).select('_id');

  return restaurants.map(r => r._id);
};

router.get('/owner/orders', auth('owner'), async (req, res) => {
  const restaurantIds = await myRestaurantIds(req);

  if (!restaurantIds.length) return res.json([]);

  const orders = await Order.find({
    restaurant: { $in: restaurantIds },
    status: { $ne: 'pending_payment' }
  })
    .populate('customer', 'name phone email')
    .populate('partner', 'name phone')
    .sort('-createdAt')
    .limit(50);

  res.json(orders);
});

router.get('/owner/partners', auth('owner'), async (req, res) =>
  res.json(
    await User.find(
      { role: 'partner', onDuty: true },
      'name phone'
    )
  )
);

// Confirm and prepare orders

router.patch('/owner/orders/:id', auth('owner'), async (req, res) => {
  const prev = {
    confirmed: 'placed',
    preparing: 'confirmed'
  }[req.body.status];

  if (!prev) return res.sendStatus(400);

  const restaurantIds = await myRestaurantIds(req);

  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      restaurant: { $in: restaurantIds },
      status: prev
    },
    { status: req.body.status },
    { new: true }
  );

  if (!o) {
    return res.status(409).json({
      error: 'Order not found or status has already changed'
    });
  }

  notify(req, o);
  res.json(o);
});

// Assign delivery partner

router.post('/owner/orders/:id/assign', auth('owner'), async (req, res) => {
  if (
    !(await User.exists({
      _id: req.body.partnerId,
      role: 'partner'
    }))
  ) {
    return res.sendStatus(400);
  }

  const restaurantIds = await myRestaurantIds(req);

  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      restaurant: { $in: restaurantIds },
      status: { $in: ['confirmed', 'preparing'] }
    },
    { partner: req.body.partnerId },
    { new: true }
  );

  if (!o) return res.sendStatus(409);

  notify(req, o);
  res.json(o);
});

// ---------- Delivery partner ----------

router.get('/partner/orders', auth('partner'), async (req, res) => {
  const pop = q =>
    q.populate('restaurant', 'name lat lng')
      .populate('customer', 'name phone email');

  const me = await User.findById(req.user.id);

  res.json({
    onDuty: !!me?.onDuty,

    mine: await pop(
      Order.find({
        partner: req.user.id,
        status: { $ne: 'delivered' }
      })
    ),

    available: me?.onDuty
      ? await pop(
          Order.find({
            partner: null,
            status: { $in: ['confirmed', 'preparing'] }
          })
        )
      : []
  });
});

router.post('/partner/orders/:id/accept', auth('partner'), async (req, res) => {
  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      partner: null,
      status: { $in: ['confirmed', 'preparing'] }
    },
    { partner: req.user.id },
    { new: true }
  );

  if (!o) return res.sendStatus(409);

  notify(req, o);
  res.json(o);
});

router.patch('/partner/orders/:id', auth('partner'), async (req, res) => {
  const from = {
    picked_up: ['confirmed', 'preparing'],
    on_the_way: ['picked_up'],
    delivered: ['on_the_way']
  }[req.body.status];

  if (!from) return res.sendStatus(400);

  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      partner: req.user.id,
      status: { $in: from }
    },
    { status: req.body.status },
    { new: true }
  );

  if (!o) return res.sendStatus(409);

  notify(req, o);
  res.json(o);
});

// ---------- Razorpay webhook ----------

router.post('/webhooks/razorpay', async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

  const exp = crypto
    .createHmac('sha256', secret || '')
    .update(req.rawBody || '')
    .digest('hex');

  if (!secret || req.headers['x-razorpay-signature'] !== exp) {
    return res.sendStatus(400);
  }

  const p = req.body.payload?.payment?.entity;

  if (
    ['payment.captured', 'order.paid'].includes(req.body.event) &&
    p?.order_id
  ) {
    const o = await Order.findOneAndUpdate(
      {
        'payment.razorpayOrderId': p.order_id,
        status: 'pending_payment'
      },
      {
        status: 'placed',
        'payment.paymentId': p.id,
        'payment.paid': true
      },
      { new: true }
    );

    if (o) notify(req, o);
  }

  res.sendStatus(200);
});

// ---------- Cancel and rating ----------

router.post('/orders/:id/cancel', auth('customer'), async (req, res) => {
  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      customer: req.user.id,
      status: { $in: ['placed', 'confirmed'] },
      partner: null
    },
    { status: 'cancelled' },
    { new: true }
  );

  if (!o) {
    return res.status(409).json({
      error: 'Order can no longer be cancelled'
    });
  }

  if (razor && o.payment?.paymentId) {
    try {
      await razor.payments.refund(o.payment.paymentId, {
        amount: Math.round(o.total * 100)
      });

      o.payment.refunded = true;
      await o.save();
    } catch (e) {
      console.error('Refund failed', e);
    }
  }

  notify(req, o);
  res.json(o);
});

router.post('/orders/:id/rate', auth('customer'), async (req, res) => {
  const s = Math.round(+req.body.stars);

  if (!(s >= 1 && s <= 5)) return res.sendStatus(400);

  const o = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      customer: req.user.id,
      status: 'delivered',
      rating: null
    },
    { rating: s },
    { new: true }
  );

  if (!o) return res.sendStatus(409);

  const r = await Restaurant.findById(o.restaurant);

  if (!r) return res.sendStatus(404);

  const n = r.ratingCount || 0;

  r.rating =
    Math.round(((r.rating || 0) * n + s) / (n + 1) * 10) / 10;

  r.ratingCount = n + 1;

  await r.save();
  res.json(o);
});

router.patch('/partner/duty', auth('partner'), async (req, res) =>
  res.json(
    await User.findByIdAndUpdate(
      req.user.id,
      { onDuty: !!req.body.onDuty },
      { new: true }
    )
  )
);

// ---------- Owner restaurant profile and menu ----------

router.get('/owner/restaurant', auth('owner'), async (req, res) => {
  const r = await myShop(req);

  res.json(
    r
      ? {
          ...r.toObject(),
          menu: await MenuItem.find({ restaurant: r._id })
        }
      : null
  );
});

router.put('/owner/restaurant', auth('owner'), async (req, res) => {
  const {
    name,
    cuisine,
    image,
    etaMin,
    deliveryFee,
    veg,
    lat,
    lng
  } = req.body;

  if (!name || typeof lat !== 'number' || typeof lng !== 'number') {
    return res.status(400).json({
      error: 'Name and map location are required'
    });
  }

  res.json(
    await Restaurant.findOneAndUpdate(
      { owner: req.user.id },
      {
        $set: {
          name,
          cuisine,
          image,
          etaMin,
          deliveryFee,
          veg: !!veg,
          lat,
          lng
        },
        $setOnInsert: {
          rating: 0,
          ratingCount: 0
        }
      },
      { upsert: true, new: true }
    )
  );
});

router.post('/owner/menu', auth('owner'), async (req, res) => {
  const r = await myShop(req);

  if (!r) {
    return res.status(400).json({
      error: 'Create your restaurant first'
    });
  }

  const { name, price, image, veg, category } = req.body;

  if (!name || !(price > 0)) {
    return res.status(400).json({
      error: 'Name and price required'
    });
  }

  res.json(
    await MenuItem.create({
      restaurant: r._id,
      name,
      price,
      image,
      veg: !!veg,
      category,
      rating: r.rating
    })
  );
});

router.delete('/owner/menu/:id', auth('owner'), async (req, res) => {
  const r = await myShop(req);

  if (!r) return res.sendStatus(404);

  await MenuItem.deleteOne({
    _id: req.params.id,
    restaurant: r._id
  });

  res.sendStatus(204);
});

// ---------- Notifications ----------

const notify = (req, o) => {
  const io = req.app.get('io');

  io.to('order:' + o.id).emit('status', {
    status: o.status
  });

  [o.customer, o.restaurantOwner, o.partner]
    .filter(Boolean)
    .forEach(id => io.to('u:' + id).emit('refresh'));
};
