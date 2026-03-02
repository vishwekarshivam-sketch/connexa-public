-- 1. tables
select tablename
from pg_tables
where schemaname = 'public'
  and tablename in (
    'notification_preferences',
    'notification_devices',
    'notifications',
    'notification_delivery_attempts',
    'notification_event_queue'
  )
order by tablename;

-- 2. triggers
select trigger_name, event_object_table
from information_schema.triggers
where event_object_schema = 'public'
  and trigger_name in (
    'trg_notifications_match_insert',
    'trg_notifications_message_insert'
  )
order by trigger_name;

-- 3. latest queue rows
select id, event_kind, recipient_user_id, match_id, message_id, status, created_at
from public.notification_event_queue
order by created_at desc
limit 20;

-- 4. latest notification rows
select id, user_id, kind, channel, state, dedupe_key, batch_key, scheduled_for, sent_at, read_at
from public.notifications
order by created_at desc
limit 20;

-- 5. delivery audit
select id, notification_id, provider, result, response_code, attempted_at
from public.notification_delivery_attempts
order by attempted_at desc
limit 20;
