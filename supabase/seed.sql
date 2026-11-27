-- =============================================================================
-- Demo catalogue, carried over from the old MySQL dump (code_camp_bd_fos.sql).
-- Prices: integer cents (USD), budget range $1.00-$3.00. image_path = object key in Storage;
-- the files live in supabase/storage/* and are uploaded by npm run db:images.
-- Restaurant 3 and 4 photos are from Unsplash (see supabase/storage/CREDITS.md).
-- Safe to re-run: it only inserts into empty tables.
-- =============================================================================

do $$
begin
  if exists (select 1 from public.categories) then
    raise notice 'seed skipped: catalogue already has data';
    return;
  end if;

  insert into public.categories (id, name, slug) overriding system value values
    (1, 'Continental', 'continental'),
    (2, 'Italian',     'italian'),
    (3, 'Chinese',     'chinese'),
    (4, 'American',    'american');

  insert into public.restaurants
    (id, category_id, name, email, phone, url, open_time, close_time, open_days, address)
  overriding system value values
    (1, 1, 'North Street Tavern',     'nthavern@mail.com',      '3547854700', 'www.northstreettavern.com', '8am',  '8pm', 'Mon-Sat', '1128 North St, White Plains'),
    (2, 2, 'Eataly',                  'eataly@gmail.com',       '0557426406', 'www.eataly.com',            '11am', '9pm', 'Mon-Sat', '800 Boylston St, Boston'),
    (3, 3, 'Nan Xiang Xiao Long Bao', 'nanxiangbao45@mail.com', '1458745855', 'www.nanxiangbao45.com',     '9am',  '8pm', 'Mon-Sat', 'Queens, New York'),
    (4, 4, 'Highlands Bar & Grill',   'hbg@mail.com',           '6545687458', 'www.hbg.com',               '7am',  '8pm', 'Mon-Sat', '812 Walter Street');

  insert into public.dishes (id, restaurant_id, title, description, price_cents, image_path) overriding system value values
    (1,  1, 'Yorkshire Lamb Patties',         'Lamb patties which melt in your mouth, and are quick and easy to make. Served hot with a crisp salad.', 200, 'yorkshire-lamb-patties.jpg'),
    (2,  1, 'Lobster Thermidor',              'Lobster Thermidor is a French dish of lobster meat cooked in a rich wine sauce, stuffed back into a lobster shell, and browned.', 300, 'lobster-thermidor.jpg'),
    (3,  4, 'Chicken Madeira',                'Chicken Madeira, like Chicken Marsala, is made with chicken, mushrooms, and a special fortified wine.', 275, 'chicken-madeira.jpg'),
    (4,  1, 'Stuffed Jacket Potatoes',        'Whole jacket potatoes stuffed with onions, garlic, tomatoes and mushrooms, finished with yoghurt, ginger, chillies and coriander.', 150, 'stuffed-jacket-potatoes.jpg'),
    (5,  2, 'Pink Spaghetti Gamberoni',       'Spaghetti with prawns in a fresh tomato sauce with garlic and chilli, garnished with parsley. From Southern Italy.', 250, 'pink-spaghetti-gamberoni.jpg'),
    (6,  2, 'Cheesy Mashed Potato',           'Deliciously cheesy, fluffy mashed potato.', 100, 'cheesy-mashed-potato.jpg'),
    (7,  2, 'Crispy Chicken Strips',          'Fried chicken strips, served with special honey mustard sauce.', 150, 'crispy-chicken-strips.jpg'),
    (8,  2, 'Lemon Grilled Chicken And Pasta','Marinated rosemary grilled chicken breast served with mashed potatoes and your choice of pasta.', 200, 'lemon-grilled-chicken-pasta.jpg'),
    (9,  3, 'Vegetable Fried Rice',           'Chinese rice wok with cabbage, beans, carrots, and spring onions.', 100, 'vegetable-fried-rice.jpg'),
    (10, 3, 'Prawn Crackers',                 '12 pieces deep-fried prawn crackers.', 125, 'prawn-crackers.jpg'),
    (11, 3, 'Spring Rolls',                   'Lightly seasoned shredded cabbage, onion and carrots, wrapped in house-made spring roll wrappers, deep fried to golden brown.', 125, 'spring-rolls.jpg'),
    (12, 3, 'Manchurian Chicken',             'Chicken pieces slow cooked with spring onions in our house-made Manchurian-style sauce.', 200, 'manchurian-chicken.jpg'),
    (13, 4, 'Buffalo Wings',                  'Fried chicken wings tossed in spicy Buffalo sauce, served with crisp celery sticks and blue cheese dip.', 200, 'buffalo-wings.jpg'),
    (14, 4, 'Mac N Cheese Bites',             'Served with our traditional spicy queso and marinara sauce.', 175, 'mac-n-cheese-bites.jpg'),
    (15, 4, 'Signature Potato Twisters',      'Spiral sliced potatoes topped with spicy queso, Monterey Jack cheese, pico de gallo, sour cream and fresh cilantro.', 125, 'signature-potato-twisters.jpg'),
    (16, 4, 'Meatballs Penne Pasta',          'Garlic-herb beef meatballs tossed in our house-made marinara sauce and penne pasta, topped with fresh parsley.', 175, 'meatballs-penne-pasta.jpg');

  update public.restaurants set image_path = 'north-street-tavern.jpg' where id = 1;
  update public.restaurants set image_path = 'eataly.jpg' where id = 2;
  update public.restaurants set image_path = 'nan-xiang-xiao-long-bao.jpg' where id = 3;
  update public.restaurants set image_path = 'highlands-bar-and-grill.jpg' where id = 4;

  -- Move identity counters past the explicit ids.
  perform setval(pg_get_serial_sequence('public.categories',  'id'), (select max(id) from public.categories));
  perform setval(pg_get_serial_sequence('public.restaurants', 'id'), (select max(id) from public.restaurants));
  perform setval(pg_get_serial_sequence('public.dishes',      'id'), (select max(id) from public.dishes));
end;
$$;
