-- Row-level security is not applied to the DELETE events Realtime sends: any
-- signed-in subscriber would learn the keys of deleted rows. Publish only
-- inserts and updates (no deletes, no truncates). Pages still notice deletions
-- because they load their data again at least once a minute.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime set (publish = 'insert, update');
  end if;
end;
$$;
