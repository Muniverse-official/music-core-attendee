alter table finger_king.rounds
  add column kind text not null default 'prediction'
  check (kind in ('prediction', 'king'));
