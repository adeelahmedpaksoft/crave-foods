// First-run content. After that everything is edited from the admin panel.
const id = (prefix, n) => `${prefix}${String(n).padStart(24 - prefix.length, '0')}`;

const menu = [
  ['Burgers', 'burger', [['Regular Burger', 170], ['Chicken Patty Burger', 250]]],
  ['Wings', 'wings', [['Regular Wings', 700], ['BBQ Blast Wings', 750], ['Golden Honey Glaze Wings', 900]]],
  ['Fries', 'fries', [['Salted Fries', 100], ['Masala Crunch Fries', 170], ['Loaded Fries', 400], ['Smoky BBQ Fries', 250], ['Signature Special Fries', 200]]],
  ['Noodles', 'noodles', [['BBQ Macaroni', 450], ['Vegetable Macaroni', 350], ['Chicken Macaroni', 450], ['Chicken Chow Mein', 600], ['Vegetable Chow Mein', 550], ['Fresh Twist Noodles', 600], ['Hotpot', 1000]]],
  ['Desi Specials', 'biryani', [['Crispy Sindhi Kachori', 50, 'kachori'], ['Sindhi Biryani', 250], ['Shami Kabab', 60, 'kabab']]],
  ['Snacks', 'nuggets', [['Chicken Nuggets', 500], ['Chicken Shami Kabab', 70, 'kabab']]],
  ['Frozen Items', 'samosa', [['Chicken Samosa', 20], ['Chicken Tikka Samosa', 50], ['Malai Boti Samosa', 50], ['Chicken Vegetable Samosa', 50], ['Vegetable Samosa', 40], ['Potato Roll', 50, 'roll'], ['Chicken Roll', 60, 'roll'], ['Vegetable Roll', 50, 'roll'], ['Kabab Roll', 100, 'roll']]],
  ['Tea', 'tea', [['Simple Tea', 150], ['Gur Tea', 200], ['Dudh Patti', 100]]],
  ['Cold Drinks', 'pepsi', [['Pepsi', 80, 'pepsi'], ['Sprite', 80, 'sprite'], ['Mirinda', 80, 'mirinda'], ['Dew', 80, 'dew']]],
];
const best = ['Chicken Patty Burger', 'BBQ Blast Wings', 'Loaded Fries', 'Sindhi Biryani', 'Chicken Chow Mein', 'Chicken Nuggets'];
const picks = ['Golden Honey Glaze Wings', 'Hotpot', 'Masala Crunch Fries', 'Dudh Patti'];

export const categories = menu.map(([name, image], i) => ({
  _id: id('ca', i + 1), name, image: `/food/${image}.webp`, sort: i + 1, active: true,
}));
let n = 0;
export const products = menu.flatMap(([, image, items], c) => items.map(([name, price, own], i) => ({
  _id: id('da', ++n), name, price, oldPrice: 0, description: '', image: `/food/${own || image}.webp`,
  category: categories[c]._id, options: [], bestSeller: best.includes(name), topDeal: picks.includes(name),
  available: true, active: true, sort: i + 1,
})));

export const settings = {
  brand: { name: 'Crave', tagline: 'Taste the Happiness', logo: '/logo.webp', primary: '#e8112d', dark: '#111111', background: '#f2f3f7' },
  contact: { phone: '0322-5602050', whatsapp: '923225602050', email: '', hours: '' },
  branches: [
    { name: 'Shah Faisal Gate', address: 'Circular Road, Shah Faisal Gate, Gujrat', phone: '0322-5602050', map: '' },
    { name: 'JPJ Road', address: 'Office No 4, Muhammad Center, JPJ Road, Gujrat', phone: '0322-5602050', map: '' },
  ],
  ordering: {
    open: true, closedMessage: 'We are closed right now. Please order a little later.',
    delivery: true, pickup: true, websiteOrders: true, whatsappOrders: true,
    deliveryFee: 0, freeDeliveryAbove: 0, minOrder: 0,
    deliveryNote: 'Delivery charges are confirmed on call.',
  },
  slides: [
    { title: 'Good food', subtitle: 'Good mood', image: '/food/burger.webp', color: '#e8112d', textColor: '#ffffff', link: '/menu' },
    { title: 'Wing it', subtitle: 'BBQ blast wings', image: '/food/wings.webp', color: '#111111', textColor: '#ffffff', link: '/menu' },
    { title: 'Fry day', subtitle: 'Every day', image: '/food/fries.webp', color: '#ffc400', textColor: '#111111', link: '/menu' },
    { title: 'Use your noodle', subtitle: 'Chow mein and more', image: '/food/noodles.webp', color: '#0f5b3a', textColor: '#ffffff', link: '/menu' },
    { title: 'Desi at heart', subtitle: 'Sindhi biryani', image: '/food/biryani.webp', color: '#ff6a13', textColor: '#111111', link: '/menu' },
    { title: 'Chai o’clock', subtitle: 'Simple, gur, dudh patti', image: '/food/tea.webp', color: '#5a2414', textColor: '#ffffff', link: '/menu' },
    { title: 'Crunch time', subtitle: 'Samosas from Rs 20', image: '/food/samosa.webp', color: '#e8112d', textColor: '#ffffff', link: '/menu' },
  ],
  sections: [
    { type: 'slides', title: 'Slider', enabled: true },
    { type: 'reorder', title: 'Hey, there!', text: 'Your go-to order is waiting.', newText: 'Your next craving is waiting.', image: '/food/combo.webp', enabled: true },
    { type: 'categories', title: 'Explore menu', enabled: true },
    { type: 'banner', title: 'Order on WhatsApp', text: 'Pick your food, tap once, and your order lands in our chat.', button: 'Order now', link: 'whatsapp', image: '/food/wings.webp', enabled: true },
    { type: 'bestSellers', title: 'Best sellers', enabled: true },
    { type: 'topDeals', title: 'Top picks', enabled: true },
    { type: 'banner', title: 'Freshly made with love', text: 'Two spots in Gujrat. Come hungry.', button: 'Find us', link: '/branches', image: '/food/biryani.webp', enabled: true },
  ],
  links: { facebook: '', instagram: '', youtube: '', tiktok: '', foodpanda: '', androidApp: '' },
  footer: { copyright: 'Crave. All rights reserved', credit: '' },
  pages: [
    { slug: 'about', title: 'About us', body: 'Crave serves burgers, wings, fries, noodles, desi specials, snacks and chai in Gujrat.\n\nFreshly made with love.' },
    { slug: 'terms', title: 'Terms & conditions', body: 'Prices are in Pakistani rupees and can change without notice.\n\nAn order is confirmed once our team contacts you. Payment is cash on delivery or at pickup.' },
    { slug: 'privacy', title: 'Privacy policy', body: 'We store your name, phone number, address and orders so that we can prepare and deliver your food. We do not sell this information.\n\nTo have your data removed, contact us on our phone number.' },
  ],
  texts: {
    delivery: 'Delivery', pickup: 'Pickup', login: 'Login', account: 'Account', search: 'Search your favorite items',
    viewAll: 'View all', addToCart: 'Add to cart', add: 'Add', reorder: 'Reorder', orderNow: 'Order now',
    soldOut: 'Sold out', orderDetails: 'Order details', emptyCart: 'Your cart is empty. Add something tasty.', goToCart: 'Go to cart',
    checkout: 'Checkout', placeOrder: 'Place order', whatsappOrder: 'Order on WhatsApp', trackOrder: 'Track order',
    branches: 'Our branches', favourites: 'Favourites', contact: 'Contact us', menu: 'Menu', home: 'Home', cart: 'Cart',
    payment: 'Cash on delivery', orderThanks: 'Order received!', orderThanksText: 'We will call you shortly to confirm.',
  },
};
