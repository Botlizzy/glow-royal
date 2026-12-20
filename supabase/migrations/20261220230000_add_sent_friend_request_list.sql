create or replace function public.glow_list_sent_friend_requests()
returns table(
  request_id uuid,
  receiver_user_id uuid,
  player_uid text,
  player_name text,
  created_at timestamptz
)
language sql
security definer
set search_path = public, auth
as $$
  select r.id, r.receiver_user_id, p.player_uid, p.player_name, r.created_at
  from public.glow_friend_requests r
  join public.glow_profiles p on p.id = r.receiver_user_id
  where r.sender_user_id = auth.uid() and r.status = 'pending'
  order by r.created_at desc;
$$;

revoke all on function public.glow_list_sent_friend_requests() from public;
grant execute on function public.glow_list_sent_friend_requests() to authenticated;
