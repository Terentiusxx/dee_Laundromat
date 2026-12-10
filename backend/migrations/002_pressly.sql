ALTER TABLE services ADD COLUMN price_configured INTEGER NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN currency TEXT NOT NULL DEFAULT 'GHS';
ALTER TABLE orders ADD COLUMN delivery_date TEXT;
ALTER TABLE orders ADD COLUMN delivery_slot TEXT;
ALTER TABLE orders ADD COLUMN delivery_fee REAL NOT NULL DEFAULT 0;
UPDATE services SET is_active=0;
UPDATE services SET name='Washing', description='Washing service.', is_active=1 WHERE id='wash';
UPDATE services SET name='Ironing', description='Ironing service.', is_active=1 WHERE id='iron';
