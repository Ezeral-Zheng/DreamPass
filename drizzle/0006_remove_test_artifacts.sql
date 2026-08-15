-- Remove development-only records that should never appear in the interview demo.
DELETE FROM dream_media WHERE dream_id IN (SELECT id FROM dreams WHERE title IN ('持久化测试梦', '公开持久化测试', '媒体测试梦', '私密测试'));
DELETE FROM interactions WHERE dream_id IN (SELECT id FROM dreams WHERE title IN ('持久化测试梦', '公开持久化测试', '媒体测试梦', '私密测试'));
DELETE FROM comments WHERE dream_id IN (SELECT id FROM dreams WHERE title IN ('持久化测试梦', '公开持久化测试', '媒体测试梦', '私密测试'));
DELETE FROM interpretations WHERE dream_id IN (SELECT id FROM dreams WHERE title IN ('持久化测试梦', '公开持久化测试', '媒体测试梦', '私密测试'));
DELETE FROM dreams WHERE title IN ('持久化测试梦', '公开持久化测试', '媒体测试梦', '私密测试');
DELETE FROM messages WHERE match_id IN (2, 3);
DELETE FROM matches WHERE id IN (2, 3);
