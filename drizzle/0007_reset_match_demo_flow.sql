-- Keep the demo match at its pre-contact state so the interviewer can experience the flow.
DELETE FROM messages WHERE match_id = 1 AND message_type = 'opening';
UPDATE matches SET status = 'suggested', initiated_by = NULL, initiated_at = NULL WHERE id = 1 AND user_a_id = 1 AND user_b_id = 2 AND dream_a_id = 1 AND dream_b_id = 4;
