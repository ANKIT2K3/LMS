-- Add starter materials to sessions in dev databases whose V4 seed already ran.
-- V4 creates curated materials first; only sessions still without any are filled.
INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
SELECT s.session_id,
       s.title || ' — Session Guide',
       'https://docs.example.com/session-guides/' || s.session_id || '.pdf',
       'DOCUMENT', 1
FROM sessions s
WHERE NOT EXISTS (
    SELECT 1 FROM session_materials sm WHERE sm.session_id = s.session_id
);

INSERT INTO session_materials (session_id, title, material_url, material_type, sort_order)
SELECT s.session_id,
       s.title || ' — Workshop Slides',
       'https://docs.example.com/session-slides/' || s.session_id || '.pdf',
       'SLIDE', 2
FROM sessions s
WHERE EXISTS (
    SELECT 1 FROM session_materials sm WHERE sm.session_id = s.session_id
      AND sm.material_url = 'https://docs.example.com/session-guides/' || s.session_id || '.pdf'
);
