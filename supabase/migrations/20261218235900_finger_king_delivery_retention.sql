-- Record the recipient's confirmed arrival date separately from dispatch.
alter table finger_king.winners add column delivered_at bigint;

create index finger_king_winners_delivery_retention
  on finger_king.winners (delivered_at)
  where delivered_at is not null and delivery_box is not null;

-- Dates are recorded at 00:00 KST. Purging on day 13 ensures deletion
-- within 14 days of actual arrival even when only the arrival date is known.
select cron.schedule('finger-king-private-data-purge', '5 * * * *', $job$
  update finger_king.winners as w
  set delivery_box = null, identity_box = null, account_key = w.id, match_key = w.id
  where (w.delivery_box is not null or w.identity_box is not null)
    and exists (
      select 1 from finger_king.rounds as r
      where r.id = w.round_id and r.published_at is not null
        and (
          r.purge_at <= (extract(epoch from now()) * 1000)::bigint
          or (r.kind = 'king' and w.delivered_at is not null
              and w.delivered_at + 13 * 86400000 <= (extract(epoch from now()) * 1000)::bigint)
          or (w.submitted_at is null and (r.close_at <= (extract(epoch from now()) * 1000)::bigint or r.completed_at is not null))
          or (r.kind = 'king' and w.selection_type = 'reserve'
              and (r.close_at <= (extract(epoch from now()) * 1000)::bigint or r.completed_at is not null))
        )
    );
$job$);
