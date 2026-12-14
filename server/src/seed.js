import 'dotenv/config';
import mongoose from 'mongoose';
import { User, Restaurant, MenuItem } from './models.js';

const img = id =>
  `https://images.unsplash.com/photo-${id}?w=700&q=80&auto=format&fit=crop`;

const data = [
  ['Napoli Pizza Co.', 'Pizza', '1513104890138-7c749659a591', 4.6, 30, false, [
    ['Margherita', 249, '1565299624946-b28f40a0ae38', true],
    ['Pepperoni Feast', 349, '1513104890138-7c749659a591', false]
  ]],
  ['Smash Burger Lab', 'Burgers', '1568901346375-23c9450c58cd', 4.4, 25, false, [
    ['Classic Smash', 199, '1568901346375-23c9450c58cd', false],
    ['Veggie Stack', 179, '1550547660-d9450f859349', true]
  ]],
  ['Spice Route', 'Indian', '1585937421612-70a008356fbe', 4.7, 35, false, [
    ['Chicken Biryani', 279, '1585937421612-70a008356fbe', false],
    ['Paneer Tikka', 229, '1567188040759-fb8a883dc6d8', true]
  ]],
  ['Green Bowl', 'Healthy', '1512621776951-a57141f2eefd', 4.5, 20, true, [
    ['Quinoa Power Bowl', 219, '1512621776951-a57141f2eefd', true],
    ['Garden Salad', 159, '1546069901-ba9599a7e63c', true]
  ]],
  ['Sakura Sushi', 'Sushi', '1579871494447-9811cf80d66c', 4.3, 40, false, [
    ['Salmon Roll', 399, '1579871494447-9811cf80d66c', false]
  ]],
  ['Sweet Treats', 'Desserts', '1563805042-7684c019e1cb', 4.8, 20, true, [
    ['Chocolate Cake', 149, '1578985545062-69928b1d9587', true],
    ['Brownie', 99, '1606313564200-e75d5e30476c', true]
  ]],
  ['Cool Sip Cafe', 'Drinks', '1544145945-f90425340c7e', 4.6, 15, true, [
    ['Cold Coffee', 99, '1461023058943-07fcbe16d735', true],
    ['Mango Smoothie', 119, '1505252585461-04db1eb84625', true]
  ]]
];

async function seedDatabase() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in server/.env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');

    // Remove old sample data.
    // This also deletes other restaurants and menu items.
    await Promise.all([
      Restaurant.deleteMany({}),
      MenuItem.deleteMany({})
    ]);

    const ph = (process.env.OWNER_PHONES || '').split(',')[0].trim();

    const owner = ph
      ? await User.findOneAndUpdate(
          { phone: ph },
          { role: 'owner' },
          { upsert: true, new: true }
        )
      : null;

    for (const [i, item] of data.entries()) {
      const [name, cuisine, image, rating, etaMin, veg, menu] = item;

      const restaurant = await Restaurant.create({
        name,
        cuisine,
        image: img(image),
        rating,
        ratingCount: 10,
        etaMin,
        deliveryFee: 30,
        veg,
        owner: i === 0 ? owner?._id : undefined,
        lat: 12.9716 + i * 0.006,
        lng: 77.5946 + i * 0.006
      });

      await MenuItem.insertMany(
        menu.map(([n, price, im, v]) => ({
          restaurant: restaurant._id,
          name: n,
          price,
          image: img(im),
          veg: v,
          category: cuisine,
          rating
        }))
      );

      console.log(`Added ${name}`);
    }

    console.log('Successfully added 7 restaurants and their menu items.');
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();