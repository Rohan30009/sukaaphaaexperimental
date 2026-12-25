-- Supabase PostgreSQL draft. Apply only to a staging instance after review.
begin;
create table taxonomy_nodes (id text primary key, parent_id text references taxonomy_nodes(id), subject text not null, title text not null, payload jsonb not null, updated_at timestamptz not null default now());
create index taxonomy_parent_idx on taxonomy_nodes(parent_id);
create table academic_sources (id text primary key, subject text not null, payload jsonb not null, updated_at timestamptz not null default now());
create table questions (id text primary key, subject text, exam_type text, year integer, topic_id text references taxonomy_nodes(id), verification_status text, payload jsonb not null, updated_at timestamptz not null default now());
create index questions_filter_idx on questions(subject,exam_type,year);
create index questions_topic_idx on questions(topic_id);
create table recall_items (id text primary key, topic_id text references taxonomy_nodes(id), subject text not null, payload jsonb not null, updated_at timestamptz not null default now());
create table flashcards (id text primary key, subject text not null, topic_id text references taxonomy_nodes(id), recall_id text references recall_items(id), payload jsonb not null, updated_at timestamptz not null default now());
create index flashcards_subject_topic_idx on flashcards(subject,topic_id);
create table flashcard_question_links (flashcard_id text references flashcards(id), question_id text references questions(id), rank integer not null, payload jsonb not null, primary key(flashcard_id,question_id));
create index flashcard_question_lookup_idx on flashcard_question_links(question_id,rank);
create table question_recall_mappings (question_id text references questions(id), recall_id text references recall_items(id), payload jsonb not null, primary key(question_id,recall_id));
-- Both endpoints are typed; explicit FKs retain card-level and module-level references.
create table flashcard_relationships (id text primary key, source_card_id text references flashcards(id), source_recall_id text references recall_items(id), target_card_id text references flashcards(id), target_recall_id text references recall_items(id), relation_type text not null, payload jsonb not null,
 check(num_nonnulls(source_card_id,source_recall_id)=1), check(num_nonnulls(target_card_id,target_recall_id)=1));
create table academic_documents (id text primary key, payload jsonb not null); -- original envelopes, diagnostic materials and auxiliary metadata
create table user_profiles (user_id uuid primary key references auth.users(id) on delete cascade, payload jsonb not null default '{}', updated_at timestamptz not null default now());
create table institutions (id uuid primary key default gen_random_uuid(), name text not null, created_at timestamptz not null default now());
create table institution_memberships (institution_id uuid references institutions(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade, role text not null check(role in ('student','admin')), created_at timestamptz not null default now(), primary key(institution_id,user_id));
create index membership_user_idx on institution_memberships(user_id);
create table subscriptions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id), institution_id uuid references institutions(id), status text not null, payload jsonb not null default '{}', updated_at timestamptz not null default now(), check(num_nonnulls(user_id,institution_id)=1));
-- User-owned records; stable local IDs support idempotent import.
do $$
declare t text;
begin
 foreach t in array array['user_attempts','user_mock_attempts','user_flashcard_state','user_recall_progress','user_diagnostic_results','user_study_plans','user_notes','user_playlists','user_daily_quiz_history','user_mains_progress','user_study_material_progress','user_preferences'] loop
 execute format('create table %I (user_id uuid not null references auth.users(id) on delete cascade, id text not null, payload jsonb not null, updated_at timestamptz not null default now(), primary key(user_id,id))',t);
 execute format('alter table %I enable row level security',t);
 execute format('create policy owner_only on %I for all to authenticated using (auth.uid()=user_id) with check (auth.uid()=user_id)',t);
 end loop;
 foreach t in array array['taxonomy_nodes','academic_sources','questions','recall_items','flashcards','flashcard_question_links','question_recall_mappings','flashcard_relationships','academic_documents'] loop
 execute format('alter table %I enable row level security',t);
 execute format('create policy authenticated_read on %I for select to authenticated using (true)',t);
 end loop;
end $$;
alter table user_profiles enable row level security;
create policy profile_owner on user_profiles for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
alter table institutions enable row level security;
alter table institution_memberships enable row level security;
alter table subscriptions enable row level security;
-- Membership management and billing writes are trusted backend-only.
create policy membership_self on institution_memberships for select to authenticated using(user_id=auth.uid());
create policy institution_member on institutions for select to authenticated using(exists(select 1 from institution_memberships m where m.institution_id=id and m.user_id=auth.uid()));
create policy subscription_owner on subscriptions for select to authenticated using(user_id=auth.uid() or exists(select 1 from institution_memberships m where m.institution_id=subscriptions.institution_id and m.user_id=auth.uid() and m.role='admin'));
-- No institutional access to personal student data by default. Future reporting must use
-- explicit consent, scoped institution records and tested policies, not broad admin bypasses.
commit;
