UPDATE services
SET description = 'Thorough wash, dry, and neat fold for everyday garments and household wear.',
    rate = 1500,
    unit = 'kg',
    price_configured = 1
WHERE id = 'wash' AND (price_configured = 0 OR rate <= 0);

UPDATE services
SET description = 'Crisp steam pressing and careful finishing for shirts, trousers, and formal wear.',
    rate = 500,
    unit = 'item',
    price_configured = 1
WHERE id = 'iron' AND (price_configured = 0 OR rate <= 0);
