import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT || '3306');
const DB_USER = process.env.DB_USER || 'u214278766_vigoto';
const DB_PASS = process.env.DB_PASS || 'Vigoto6&8!';
const DB_NAME = process.env.DB_NAME || 'u214278766_vigotodb';

const pool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASS,
  database: DB_NAME,
  port: DB_PORT,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Auto-create the database if it doesn't exist yet
async function ensureDatabase(): Promise<void> {
  const conn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASS,
  });
  await conn.execute(
    `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await conn.end();
  console.log(`🗄  Database '${DB_NAME}' ready`);
}

// Singleton init promise — prevents race conditions on startup
let initPromise: Promise<void> | null = null;

async function ensureInit(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureDatabase();
      await initSchema();
      await runMigrations();
    })();
  }
  return initPromise;
}

// ── Public query function ─────────────────────────────────────────────────────
export async function query(sql: string, values: any[] = []): Promise<any> {
  await ensureInit();
  try {
    const [result] = await pool.execute(sql, values);
    return result;
  } catch (error: any) {
    console.error('DB error:', sql.slice(0, 120), '\n', error.message);
    throw error;
  }
}

// ── Migrations ────────────────────────────────────────────────────────────────
async function runMigrations() {
  // Ensure migrations table exists
  await pool.execute(`CREATE TABLE IF NOT EXISTS _migrations (
    name VARCHAR(191) PRIMARY KEY,
    ran_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  const migrations: { name: string; sql: string }[] = [
    {
      name: 'add_video_url_to_products',
      sql: `ALTER TABLE products ADD COLUMN video_url TEXT`
    },
    {
      name: 'create_product_videos_table',
      sql: `CREATE TABLE IF NOT EXISTS product_videos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        product_id INT NOT NULL,
        url TEXT NOT NULL,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
      )`
    },
    {
      name: 'create_categories_table',
      sql: `CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(191) NOT NULL UNIQUE,
        icon VARCHAR(20) DEFAULT '🛍️',
        color VARCHAR(100) DEFAULT 'from-gray-100 to-gray-50',
        active TINYINT(1) DEFAULT 1,
        sort_order INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    },
    {
      name: 'seed_categories',
      sql: `INSERT IGNORE INTO categories (name,icon,color,sort_order) VALUES
        ('Western','👗','from-rose-100 to-pink-50',1),
        ('Ethnic','🥻','from-amber-100 to-yellow-50',2),
        ('Footwear','👡','from-purple-100 to-violet-50',3),
        ('Beauty','💄','from-red-100 to-rose-50',4),
        ('Add-Ons','👜','from-teal-100 to-cyan-50',5)`
    },
    {
      name: 'create_banners_table',
      sql: `CREATE TABLE IF NOT EXISTS banners (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        subtitle TEXT,
        cta_text VARCHAR(100) DEFAULT 'Shop Now',
        cta_url VARCHAR(255) DEFAULT '/products',
        image_url TEXT,
        bg_color VARCHAR(100) DEFAULT 'from-pink-50 to-rose-100',
        active TINYINT(1) DEFAULT 1,
        sort_order INT DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    },
    {
      name: 'seed_banners',
      sql: `INSERT IGNORE INTO banners (title,subtitle,cta_text,cta_url,image_url,bg_color,sort_order) VALUES
        ('New Season','Ethnic Arrivals','Shop Ethnic','/products?cat=Ethnic','https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&auto=format&fit=crop','from-amber-50 to-rose-100',1),
        ('Western','Trend Collection','Shop Western','/products?cat=Western','https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&auto=format&fit=crop','from-pink-50 to-purple-100',2),
        ('Step in Style','Footwear Edit','Shop Shoes','/products?cat=Footwear','https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800&auto=format&fit=crop','from-violet-50 to-indigo-100',3)`
    },
    {
      name: 'create_settings_table',
      sql: `CREATE TABLE IF NOT EXISTS settings (
        \`key\` VARCHAR(191) PRIMARY KEY,
        value TEXT,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )`
    },
    {
      name: 'seed_settings',
      sql: `INSERT IGNORE INTO settings (\`key\`,value) VALUES
        ('logo_url',''),
        ('announcement','🚚 Same Day Free Delivery in Madurai | Free Shipping above ₹999'),
        ('announcement_active','1'),
        ('site_name','Vigoto Fashion'),
        ('upi_id','vigoto@upi')`
    },
    {
      name: 'create_analytics_sessions_table',
      sql: `CREATE TABLE IF NOT EXISTS analytics_sessions (
        id VARCHAR(191) PRIMARY KEY,
        user_id INT,
        ip VARCHAR(45),
        user_agent TEXT,
        referrer TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    },
    {
      name: 'create_analytics_events_table',
      sql: `CREATE TABLE IF NOT EXISTS analytics_events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        session_id VARCHAR(191) NOT NULL,
        user_id INT,
        event_type VARCHAR(50) NOT NULL,
        page VARCHAR(255),
        product_id INT,
        duration INT DEFAULT 0,
        ip VARCHAR(45),
        referrer TEXT,
        user_agent TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`
    },
    {
      name: 'create_review_images_table',
      sql: `CREATE TABLE IF NOT EXISTS review_images (
        id INT AUTO_INCREMENT PRIMARY KEY,
        review_id INT NOT NULL,
        url TEXT NOT NULL,
        FOREIGN KEY (review_id) REFERENCES reviews(id) ON DELETE CASCADE
      )`
    },
    {
      name: 'add_review_title_body',
      sql: `ALTER TABLE reviews ADD COLUMN title VARCHAR(255)`
    },
  ];

  for (const m of migrations) {
    const [rows] = await pool.execute(
      `SELECT name FROM _migrations WHERE name=?`, [m.name]
    ) as any[];
    if ((rows as any[]).length) continue;
    try {
      await pool.execute(m.sql);
      await pool.execute(`INSERT IGNORE INTO _migrations (name) VALUES (?)`, [m.name]);
      console.log(`✅ Migration applied: ${m.name}`);
    } catch (e: any) {
      if (!e.message?.includes('Duplicate column') && !e.message?.includes('already exists')) {
        console.warn(`⚠️  Migration skipped (${m.name}):`, e.message);
      }
      try { await pool.execute(`INSERT IGNORE INTO _migrations (name) VALUES (?)`, [m.name]); } catch {}
    }
  }
}

// ── Schema init ───────────────────────────────────────────────────────────────
async function initSchema() {
  console.log('📦 Initialising MySQL database...');

  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      phone VARCHAR(20),
      role VARCHAR(20) DEFAULT 'user',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS addresses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      line1 TEXT NOT NULL,
      line2 TEXT,
      city VARCHAR(100) NOT NULL,
      state VARCHAR(100) NOT NULL,
      pincode VARCHAR(20) NOT NULL,
      is_default TINYINT(1) DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      subcategory VARCHAR(100),
      price DOUBLE NOT NULL,
      mrp DOUBLE NOT NULL,
      brand VARCHAR(100) DEFAULT 'Vigoto',
      description TEXT,
      tags TEXT DEFAULT '[]',
      rating DOUBLE DEFAULT 0.0,
      reviews INT DEFAULT 0,
      stock INT DEFAULT 0,
      sold INT DEFAULT 0,
      featured TINYINT(1) DEFAULT 0,
      is_new TINYINT(1) DEFAULT 0,
      active TINYINT(1) DEFAULT 1,
      video_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS product_videos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      url TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS product_images (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      url TEXT NOT NULL,
      sort_order INT DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS product_sizes (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      size VARCHAR(50) NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS coupons (
      id INT AUTO_INCREMENT PRIMARY KEY,
      code VARCHAR(191) NOT NULL UNIQUE,
      type VARCHAR(20) NOT NULL,
      value DOUBLE NOT NULL,
      min_order DOUBLE DEFAULT 0,
      max_discount DOUBLE DEFAULT 9999,
      usage_limit INT DEFAULT 100,
      used_count INT DEFAULT 0,
      description TEXT,
      active TINYINT(1) DEFAULT 1,
      expires VARCHAR(20) NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS orders (
      id VARCHAR(191) PRIMARY KEY,
      user_id INT,
      subtotal DOUBLE NOT NULL,
      discount DOUBLE DEFAULT 0,
      delivery_charge DOUBLE DEFAULT 0,
      total DOUBLE NOT NULL,
      coupon_code VARCHAR(50),
      coupon_discount DOUBLE DEFAULT 0,
      status VARCHAR(30) DEFAULT 'processing',
      payment_method VARCHAR(30) DEFAULT 'UPI',
      payment_id VARCHAR(255),
      addr_name VARCHAR(255),
      addr_phone VARCHAR(20),
      addr_line1 TEXT,
      addr_line2 TEXT,
      addr_city VARCHAR(100),
      addr_state VARCHAR(100),
      addr_pincode VARCHAR(20),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      shipped_at DATETIME,
      delivered_at DATETIME,
      cancelled_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS order_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id VARCHAR(191) NOT NULL,
      product_id INT,
      name VARCHAR(255) NOT NULL,
      image TEXT,
      price DOUBLE NOT NULL,
      size VARCHAR(50),
      qty INT NOT NULL DEFAULT 1,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    )`,
    `CREATE TABLE IF NOT EXISTS cart (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      size VARCHAR(50) NOT NULL,
      qty INT NOT NULL DEFAULT 1,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      UNIQUE KEY unique_cart_item (user_id, product_id, size)
    )`,
    `CREATE TABLE IF NOT EXISTS wishlist (
      user_id INT NOT NULL,
      product_id INT NOT NULL,
      added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS reviews (
      id INT AUTO_INCREMENT PRIMARY KEY,
      product_id INT NOT NULL,
      user_id INT,
      order_id VARCHAR(191),
      rating INT NOT NULL,
      title VARCHAR(255),
      body TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    )`,
  ];

  for (const sql of tables) {
    try { await pool.execute(sql); } catch (e: any) {
      console.warn('Schema warning:', e.message);
    }
  }

  await seedData();
  console.log('✅ Database ready!');
}

// ── Seed data ─────────────────────────────────────────────────────────────────
async function seedData() {
  const [rows] = await pool.execute('SELECT COUNT(*) as cnt FROM users') as any[];
  if ((rows as any[])[0].cnt > 0) return;
  console.log('🌱 Seeding...');

  await pool.execute(`INSERT IGNORE INTO users (name,email,password,phone,role) VALUES
    ('Admin','admin@vigoto.com','$2a$10$7FZqa.31VvzE/ccxPA.D6.Izv1W1Sql.LJKGAFrE55Q9hF/1ExXt6','9999999999','admin'),
    ('Priya S','user@test.com','$2a$10$Nvqsni3xRVkW5BBDmILan.wqaqCXowecVsx236Xc6xsPmthOBTSMW','8888888888','user')`);

  const prods: any[][] = [
    ['Floral Wrap Maxi Dress','Western','Dresses',1299,2499,'Vigoto','Elegant floral wrap dress made from breathable cotton-linen blend.',4.2,128,50,243,1,0],
    ['High-Waist Slim Fit Jeans','Western','Jeans',899,1799,'Vigoto','Classic high-waist slim fit jeans crafted from premium stretch denim.',4.5,89,30,156,0,1],
    ['Casual Graphic T-Shirt','Western','T-Shirts',499,999,'Vigoto','Soft 100% cotton graphic tee with unique artistic prints.',4.0,67,100,312,0,0],
    ['Linen Summer Blazer','Western','Outerwear',2199,3999,'Vigoto','Sophisticated linen blazer for casual and semi-formal occasions.',4.7,45,20,78,1,0],
    ['Embroidered Anarkali Suit','Ethnic','Suits',2499,4999,'Vigoto','Stunning hand-embroidered Anarkali suit with intricate thread work.',4.6,203,25,189,1,0],
    ['Cotton Printed Kurti','Ethnic','Kurtis',799,1599,'Vigoto','Comfortable everyday cotton kurti with vibrant block print.',4.3,156,60,421,0,1],
    ['Palazzo Pant Set','Ethnic','Sets',1299,2499,'Vigoto','Stylish co-ord palazzo set with a matching printed top.',4.1,89,40,134,0,0],
    ['Silk Bandhani Dupatta','Ethnic','Dupattas',599,1199,'Vigoto','Traditional Bandhani print silk dupatta.',4.4,67,80,289,0,0],
    ['Block Heel Sandals','Footwear','Heels',1499,2999,'Vigoto','Elegant block heel sandals with cushioned footbed.',4.5,112,35,267,1,0],
    ['Sports Running Shoes','Footwear','Sports',2299,4499,'Vigoto','High-performance running shoes with advanced air-cushion sole.',4.8,234,45,378,0,1],
    ['Comfortable Slip-On Flats','Footwear','Flats',799,1599,'Vigoto','Effortlessly stylish slip-on flats with memory foam insole.',4.2,78,55,198,0,0],
    ['Beaded Flip Flops','Footwear','Flip-Flops',399,799,'Vigoto','Fun beaded flip flops perfect for beach days.',4.0,45,70,156,0,0],
    ['Rose Glow Face Serum','Beauty','Skincare',649,1299,'Vigoto Glow','Lightweight rose-extract face serum with hyaluronic acid and vitamin C.',4.6,189,100,567,1,0],
    ['Matte Lipstick Set (6 pcs)','Beauty','Makeup',449,899,'Vigoto Glow','Set of 6 long-lasting matte lipsticks in trending shades.',4.3,134,80,445,0,1],
    ['Minimalist Gold Watch','Add-Ons','Watches',1999,3999,'Vigoto Luxe','Sleek minimalist watch with genuine leather strap and Japanese movement.',4.7,98,30,213,1,0],
    ['Woven Leather Handbag','Add-Ons','Bags',1799,3499,'Vigoto Luxe','Handcrafted woven leather handbag with gold hardware.',4.5,76,25,167,1,0],
  ];
  for (const p of prods) {
    await pool.execute(
      'INSERT INTO products (name,category,subcategory,price,mrp,brand,description,rating,reviews,stock,sold,featured,is_new) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
      p
    );
  }

  const imgs: [number,string,number][] = [
    [1,'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600&auto=format&fit=crop',0],
    [1,'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&auto=format&fit=crop',1],
    [2,'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&auto=format&fit=crop',0],
    [3,'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop',0],
    [4,'https://images.unsplash.com/photo-1594938298603-c8148c4b4e37?w=600&auto=format&fit=crop',0],
    [5,'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&auto=format&fit=crop',0],
    [5,'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&auto=format&fit=crop',1],
    [6,'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=600&auto=format&fit=crop',0],
    [7,'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop',0],
    [8,'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&auto=format&fit=crop',0],
    [9,'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&auto=format&fit=crop',0],
    [9,'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?w=600&auto=format&fit=crop',1],
    [10,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop',0],
    [10,'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&auto=format&fit=crop',1],
    [11,'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&auto=format&fit=crop',0],
    [12,'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&auto=format&fit=crop',0],
    [13,'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop',0],
    [13,'https://images.unsplash.com/photo-1601612628452-9e99ced43524?w=600&auto=format&fit=crop',1],
    [14,'https://images.unsplash.com/photo-1586495777744-4e6232bf4400?w=600&auto=format&fit=crop',0],
    [15,'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600&auto=format&fit=crop',0],
    [15,'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&auto=format&fit=crop',1],
    [16,'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop',0],
    [16,'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=600&auto=format&fit=crop',1],
  ];
  for (const [pid, url, ord] of imgs) {
    await pool.execute('INSERT INTO product_images (product_id,url,sort_order) VALUES (?,?,?)', [pid, url, ord]);
  }

  const szs: [number,string][] = [
    [1,'XS'],[1,'S'],[1,'M'],[1,'L'],[1,'XL'],
    [2,'26'],[2,'28'],[2,'30'],[2,'32'],[2,'34'],
    [3,'XS'],[3,'S'],[3,'M'],[3,'L'],[3,'XL'],[3,'XXL'],
    [4,'S'],[4,'M'],[4,'L'],[4,'XL'],
    [5,'S'],[5,'M'],[5,'L'],[5,'XL'],
    [6,'S'],[6,'M'],[6,'L'],[6,'XL'],[6,'XXL'],
    [7,'S'],[7,'M'],[7,'L'],[7,'XL'],
    [9,'36'],[9,'37'],[9,'38'],[9,'39'],[9,'40'],[9,'41'],
    [10,'6'],[10,'7'],[10,'8'],[10,'9'],[10,'10'],[10,'11'],
    [11,'36'],[11,'37'],[11,'38'],[11,'39'],[11,'40'],
    [12,'36'],[12,'37'],[12,'38'],[12,'39'],[12,'40'],
    [15,'Free Size'],[16,'Free Size'],
  ];
  for (const [pid, size] of szs) {
    await pool.execute('INSERT INTO product_sizes (product_id,size) VALUES (?,?)', [pid, size]);
  }

  await pool.execute(`INSERT IGNORE INTO coupons (code,type,value,min_order,max_discount,usage_limit,used_count,description,active,expires) VALUES
    ('NFNEW15','percent',15,0,500,100,23,'15% off on first order',1,'2026-12-31'),
    ('SAVE300','flat',300,1999,300,50,12,'₹300 off on orders above ₹1999',1,'2026-12-31'),
    ('VIGOTO10','percent',10,999,200,200,45,'10% off on orders above ₹999',1,'2026-12-31')`);
}

export { pool };
