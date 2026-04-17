-- Run this AFTER database.sql to add product images
-- Uses free Unsplash images

USE vigoto;

-- Product images (matched to seeded products by name order: IDs 1-16)
INSERT INTO product_images (product_id, url, sort_order) VALUES
-- 1: Floral Wrap Maxi Dress
(1, 'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600&auto=format&fit=crop', 0),
(1, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&auto=format&fit=crop', 1),
-- 2: High-Waist Slim Fit Jeans
(2, 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&auto=format&fit=crop', 0),
(2, 'https://images.unsplash.com/photo-1475178626620-a4d074967452?w=600&auto=format&fit=crop', 1),
-- 3: Casual Graphic T-Shirt
(3, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&auto=format&fit=crop', 0),
-- 4: Linen Summer Blazer
(4, 'https://images.unsplash.com/photo-1594938298603-c8148c4b4e37?w=600&auto=format&fit=crop', 0),
-- 5: Embroidered Anarkali Suit
(5, 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&auto=format&fit=crop', 0),
(5, 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&auto=format&fit=crop', 1),
-- 6: Cotton Printed Kurti
(6, 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=600&auto=format&fit=crop', 0),
-- 7: Palazzo Pant Set
(7, 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop', 0),
-- 8: Silk Bandhani Dupatta
(8, 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&auto=format&fit=crop', 0),
-- 9: Block Heel Sandals
(9, 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&auto=format&fit=crop', 0),
(9, 'https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?w=600&auto=format&fit=crop', 1),
-- 10: Sports Running Shoes
(10, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&auto=format&fit=crop', 0),
(10, 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&auto=format&fit=crop', 1),
-- 11: Comfortable Slip-On Flats
(11, 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&auto=format&fit=crop', 0),
-- 12: Beaded Flip Flops
(12, 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&auto=format&fit=crop', 0),
-- 13: Rose Glow Face Serum
(13, 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop', 0),
(13, 'https://images.unsplash.com/photo-1601612628452-9e99ced43524?w=600&auto=format&fit=crop', 1),
-- 14: Matte Lipstick Set
(14, 'https://images.unsplash.com/photo-1586495777744-4e6232bf4400?w=600&auto=format&fit=crop', 0),
-- 15: Minimalist Gold Watch
(15, 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600&auto=format&fit=crop', 0),
(15, 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=600&auto=format&fit=crop', 1),
-- 16: Woven Leather Handbag
(16, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop', 0),
(16, 'https://images.unsplash.com/photo-1594223274512-ad4803739b7c?w=600&auto=format&fit=crop', 1);

-- Product sizes
INSERT INTO product_sizes (product_id, size) VALUES
(1,'XS'),(1,'S'),(1,'M'),(1,'L'),(1,'XL'),
(2,'26'),(2,'28'),(2,'30'),(2,'32'),(2,'34'),
(3,'XS'),(3,'S'),(3,'M'),(3,'L'),(3,'XL'),(3,'XXL'),
(4,'XS'),(4,'S'),(4,'M'),(4,'L'),(4,'XL'),
(5,'S'),(5,'M'),(5,'L'),(5,'XL'),
(6,'S'),(6,'M'),(6,'L'),(6,'XL'),(6,'XXL'),
(7,'S'),(7,'M'),(7,'L'),(7,'XL'),
(9,'36'),(9,'37'),(9,'38'),(9,'39'),(9,'40'),(9,'41'),
(10,'6'),(10,'7'),(10,'8'),(10,'9'),(10,'10'),(10,'11'),
(11,'36'),(11,'37'),(11,'38'),(11,'39'),(11,'40'),
(12,'36'),(12,'37'),(12,'38'),(12,'39'),(12,'40'),
(15,'Free Size'),
(16,'Free Size');
