-- Forms and their responses. Only adds; safe to re-run. The example form (is_example) goes with one button.
create table if not exists forms (
  id text primary key,
  slug text not null unique,
  title text not null default '',
  description text not null default '',
  questions jsonb not null default '[]'::jsonb,  -- [{ id, type, title, required, options? }]
  thanks text not null default '',
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists responses (
  id text primary key,
  form_id text not null references forms (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,    -- { questionId: "text" | ["choice", …] }
  is_example boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists responses_form_idx on responses (form_id, created_at desc);

insert into forms (id, slug, title, description, questions, thanks, is_example) values (
  'example', 'contact-us', 'Tell us about your project',
  'Five short questions. It takes a minute.',
  '[
    {"id": "q1", "type": "short", "title": "What is your name?", "required": true},
    {"id": "q2", "type": "email", "title": "Your email, so we can answer", "required": true},
    {"id": "q3", "type": "choice", "title": "What do you need?", "required": true, "options": ["A website", "An online shop", "A mobile app", "Something else"]},
    {"id": "q4", "type": "multi", "title": "Which matters most?", "required": false, "options": ["Speed", "Price", "Design", "Support"]},
    {"id": "q5", "type": "long", "title": "Tell us a little more", "required": false},
    {"id": "q6", "type": "yesno", "title": "May we call you?", "required": false}
  ]'::jsonb,
  'Thank you! We will write back within a day.', true
) on conflict (id) do nothing;
insert into responses (id, form_id, answers, is_example) values
  ('example-1', 'example', '{"q1": "Anna Lee", "q2": "anna@example.com", "q3": "An online shop", "q4": ["Design", "Price"], "q5": "We sell handmade candles.", "q6": "Yes"}'::jsonb, true),
  ('example-2', 'example', '{"q1": "Tom Hart", "q2": "tom@example.com", "q3": "A website", "q4": ["Speed"], "q6": "No"}'::jsonb, true)
on conflict (id) do nothing;
