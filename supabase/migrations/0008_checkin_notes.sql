-- A free-text note the patient writes about a problem or their day. The
-- row-level security of check_ins covers it: the patient writes, linked family
-- read.

alter table public.check_ins add column note text
  check (note is null or (note ~ '\S' and char_length(note) <= 1000));
