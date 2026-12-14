alter table finger_king.winners
  add column selection_type text not null default 'primary'
  constraint finger_king_winner_selection_type check (selection_type in ('primary', 'reserve'));
