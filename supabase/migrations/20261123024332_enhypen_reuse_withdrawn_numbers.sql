-- Keep cancelled numbers in the audit list while allowing active winners to reuse them.
drop index public.enhypen_winner_number_key;

create unique index enhypen_winner_number_key
  on public.enhypen_winner_list
  ((case
    when winner_number ~ '^[0-9]+$' then (winner_number::numeric)::text
    else upper(winner_number)
  end))
  where selection = 'primary' and winner_number is not null;
