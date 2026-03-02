ALTER TABLE matches
  ADD COLUMN IF NOT EXISTS relationship_intent text CHECK (relationship_intent IN ('friendship', 'dating')),
  ADD COLUMN IF NOT EXISTS route_reveal_state text CHECK (route_reveal_state IN ('locked', 'unlocked')) DEFAULT 'locked',
  ADD COLUMN IF NOT EXISTS route_reveal_unlocked_at timestamptz;

CREATE INDEX IF NOT EXISTS matches_route_reveal_state_idx ON matches (route_reveal_state);
