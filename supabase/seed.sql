-- =========================================================================
-- FitnessCh — optional seed data
-- Run after schema.sql if you want the same demo gyms/trainers used in the
-- original prototype. Safe to skip entirely on a real deployment.
-- =========================================================================

insert into public.gyms (id, owner_id, name, location, founded, tags, description, photo_url, lat, lng, status)
values
  ('11111111-1111-1111-1111-111111111111', null, 'Reef Strength Club', 'Malé City', 2018,
   array['Free weights','Sauna','Recovery room'],
   'A no-frills strength gym in the heart of Malé built around powerlifting platforms and a serious free-weight floor.',
   'https://images.unsplash.com/photo-1761839258420-5c3e2f2e2a74?fm=jpg&q=60&w=1200&auto=format&fit=crop',
   4.1755, 73.5093, 'active'),
  ('22222222-2222-2222-2222-222222222222', null, 'Hulhumalé Fitness Collective', 'Hulhumalé', 2021,
   array['Pool','Group classes','Sauna'],
   'A community-driven facility with a lap pool, group HIIT classes, and a rooftop training deck overlooking the lagoon.',
   'https://dhshr15av118h.cloudfront.net/2024/11/mid-feat-1920x915-1.jpg',
   4.2105, 73.5411, 'active'),
  ('33333333-3333-3333-3333-333333333333', null, 'Villimalé Athletic Base', 'Villimalé', 2016,
   array['Functional training','Boxing ring','Outdoor track'],
   'Home to the island''s only boxing ring and a functional training yard built for combat sport athletes and weekend warriors alike.',
   'https://images.unsplash.com/photo-1545507268-27d6d8354f41?fm=jpg&q=60&w=1200&auto=format&fit=crop',
   4.1653, 73.5253, 'active')
on conflict (id) do nothing;

insert into public.trainers (id, owner_id, gym_id, name, specialties, rate, bio, diet, schedule, photo_url, status)
values
  ('a1111111-1111-1111-1111-111111111111', null, '11111111-1111-1111-1111-111111111111',
   'Ahmed Rasheed', array['Powerlifting','Strength & Conditioning'], 350,
   'National-level powerlifter turned coach, 9 years training experience. Certified NASM-CPT.',
   'High protein, calorie-cycled around training days. No fad diets, no shortcuts — food is treated as training equipment.',
   '[{"day":"Monday","start":"06:00","end":"07:00","specialty":"Powerlifting"},{"day":"Monday","start":"17:00","end":"18:00","specialty":"Strength & Conditioning"},{"day":"Tuesday","start":"06:00","end":"07:00","specialty":"Powerlifting"},{"day":"Wednesday","start":"06:00","end":"07:00","specialty":"Powerlifting"},{"day":"Wednesday","start":"17:00","end":"18:00","specialty":"Strength & Conditioning"},{"day":"Thursday","start":"06:00","end":"07:00","specialty":"Strength & Conditioning"},{"day":"Friday","start":"16:00","end":"17:00","specialty":"Powerlifting"},{"day":"Saturday","start":"09:00","end":"10:00","specialty":"Strength & Conditioning"}]',
   'https://images.unsplash.com/photo-1653587108842-58a9416a0ce9?fm=jpg&q=60&w=800&auto=format&fit=crop', 'active'),
  ('a2222222-2222-2222-2222-222222222222', null, '22222222-2222-2222-2222-222222222222',
   'Fathimath Zahira', array['HIIT','Weight Loss','Group Coaching'], 280,
   '6 years coaching group and 1:1 sessions. Specializes in sustainable fat-loss programming for beginners.',
   'Flexible dieting approach — no food is off limits, focus on protein targets and portion awareness over strict rules.',
   '[{"day":"Monday","start":"17:30","end":"18:30","specialty":"Group Coaching"},{"day":"Tuesday","start":"06:30","end":"07:30","specialty":"HIIT"},{"day":"Wednesday","start":"17:30","end":"18:30","specialty":"Weight Loss"},{"day":"Thursday","start":"06:30","end":"07:30","specialty":"HIIT"},{"day":"Friday","start":"17:30","end":"18:30","specialty":"Group Coaching"},{"day":"Saturday","start":"08:00","end":"09:00","specialty":"Weight Loss"},{"day":"Sunday","start":"09:00","end":"10:00","specialty":"HIIT"}]',
   'https://images.unsplash.com/photo-1653587108842-58a9416a0ce9?fm=jpg&q=60&w=800&auto=format&fit=crop', 'active'),
  ('a3333333-3333-3333-3333-333333333333', null, '33333333-3333-3333-3333-333333333333',
   'Ibrahim Nasih', array['Boxing','Functional Training'], 400,
   'Former amateur boxer, 11 years in combat sport conditioning. Works with athletes prepping for competition.',
   'Weight-class conscious nutrition — cut and maintenance phases planned around fight or event dates.',
   '[{"day":"Monday","start":"18:00","end":"19:00","specialty":"Boxing"},{"day":"Tuesday","start":"18:00","end":"19:00","specialty":"Functional Training"},{"day":"Wednesday","start":"18:00","end":"19:00","specialty":"Boxing"},{"day":"Thursday","start":"18:00","end":"19:00","specialty":"Functional Training"},{"day":"Friday","start":"18:00","end":"19:00","specialty":"Boxing"},{"day":"Saturday","start":"10:00","end":"11:00","specialty":"Functional Training"}]',
   'https://images.unsplash.com/photo-1653587108842-58a9416a0ce9?fm=jpg&q=60&w=800&auto=format&fit=crop', 'active')
on conflict (id) do nothing;
