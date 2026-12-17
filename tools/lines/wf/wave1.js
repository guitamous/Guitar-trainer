export const meta = {
  name: 'lines-recipe-analysis',
  description: 'Fan out analysts over the 00 STUDY/lines.db indicator table, adversarially verify each, and synthesize a first recipe book',
  phases: [
    { title: 'Analyze', detail: 'seven topic analysts query lines.db and report findings with breadth and jam use' },
    { title: 'Verify', detail: 'one skeptical verifier per analyst re-runs and tries to refute' },
    { title: 'Synthesize', detail: 'recipe book v0 + build priorities for the new engine' },
  ],
}

const BASE = `
CONTEXT: A guitar-solo practice app has a "jam partner" that improvises jazz lines. We restarted how it learns (docs/lines.md in the repo c:/Users/두성시스템컴퓨터/Desktop/app): decompose real lines into FEW skeleton words, record rich context INDICATORS for every piece, find POPULAR RECIPES (combinations used by many performers across many tunes, not song-specific), and explain WHERE/WHY each is used so the jam partner can use it. Lesson: the first engine had a big word dictionary without usage knowledge and sounded like "someone using newly learned small words anywhere with no breath control". The user listens at home; today we only analyse (no engine changes).

DATA (read-only): SQLite c:/Users/두성시스템컴퓨터/Desktop/app/00 STUDY/lines.db built from the Weimar Jazz Database (456 solos, 78 performers, 302 tunes, 200,809 notes; almost all horns: only 6 guitar solos by 3 players, so use guitar+keys (inst_family guitar/keys) as the 'does it transfer to guitar' check).
Tables (inspect with pragma table_info; the 'indicators' table lists every indicator with Korean name, group, level, kind and definition):
  solos (one row per solo: performer, compid, era early/bebop/mainstream/modern/free, inst_family, tempo_band5/3, bpm, feel, tonality_type, form_type, key_mode, breath_ratio, gap_cv, landing_rate ...)
  spans (chord blocks: chord_job, cad_role, chord_dur, next_motion, dom_target, unit_type/unit_pos (ii-V-I...), turnaround_pos, rn_key, diatonic, rn_local, local_src ...)
  beats (per beat: chord family/root/qual, section/bar_in_section/chorus flags, chorus_id/rel_chorus, phase4/8/12, beat_class/beat_cell, sub_group/prev_group/run_len, dens_w2, nps2s, change_arrival/anticipated_pc, in_breath, rest_elapsed_b/s, land_beat ...)
  notes (per note: onset_s, dur_s, pitch, t (beats from solo start, felt position), bi, span_id, phrase_id, aseg_id, slot/slot3, beat_pos/beat_w, btc/btc_b, since_change/since_b, ioi_*, dur_beats, hold, sync, chord_rel, tone_class (CT/T/ALT/AV/OUT), word/wdir/wsub/tok (skeleton word: L landing (on-beat chord tone, or 'push' anticipation) / S scale step / C chromatic-outside step / A chord-tone skip / H hold-repeat / T tension skip / O outside skip (wsub alt) / N no chord; direction + - 0 ·), chord_rel_push, rest_after, approach (approach type into landings), land_rel, span_first, left_job, iv_prev/iv_next, run_len/run_pos/step_run/chrom_run, reg_zone/reg_rel, prev_move/move_next, ph_idx/ph_ridx/ph_pos/ph_decile/ph_hbt, ph_elapsed_b/s, prev_tok1/prev_tok2/prev_land_rel, deg_key/deg_local, lp/lp_class (loudness rel. to phrase), art/art_class ...)
  phrases (seg='native' = expert phrases, seg='aseg' = segments cut by silence >= max(0.5 beat, 0.3 s); n_notes, len_s, len_b, plen_class, short, gap_before_s/_b, onset_gap_before_b, gap_rel, long_breath_before, para_id/idx_in_para/para_len/para_role/para_elapsed_s, prev_len_b, next_gap_b, prev_class, short_run, start_pos/start_slot3/pickup/pickup_len/start_vs_change/start_phase4/start_phase8/start_form_bar, end_pos/end_slot/end_dur_b/end_rel/end_tc/end_job/end_vs_change/end_phase4/end_form_bar, idea_class (new/rep#/seq+/seq-/back#N/glued/cont/void->new), idea_main, start_run/iv5_sim/echo_shift, arc_drift/arc_peak_q/zone_*, range_st, start_jump, prev_end_zone)
  paragraphs (para_id, n_phrases, dur_s, bars)
  units (seg='path': landing-to-landing token paths (key like 'S- L-', n_between, beats_between, iv_land, chg, land_a_rel, land_b_rel, rhythm_sig, lb_span, prev_key, next_key, idx_in_phrase, last_in_phrase); seg='idea': expert IDEA units (key, idea_type, idea_glue, idea_backref, idea_mod, idea_void); seg='cross': note pairs across chord changes (key 'from>to(interval)', cross_class, gt_move, left_job))
  view v_notes = notes joined with beats (b_*), spans (s_*), native phrase (p_*), solos (o_*): one flat table for GROUP BY.
DESIGN SPEC (read it first): C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines/design.json  (keys: synthesize.recipe_spec = recipe families F1-F6 and popularity gates; synthesize.breath_spec; synthesize.skeleton_words; synthesize.data_semantics; synthesize.catalog = 105 indicators with measured numbers).
RULES FOR EVIDENCE:
- Breadth is performer-balanced: always report n, distinct performers (of 78), distinct tunes (compid), eras; flag anything where one performer dominates (top performer share), and prefer per-performer rates (median across performers with enough opportunities) over pooled rates. Coltrane alone is 9.7% of notes.
- For "where is it used" give context lift = rate in context / rate overall, with performer-level consistency (how many eligible performers show lift > 1) or a performer bootstrap; beware confounds (era, tempo band, instrument, tonality type). Exclude FREE solos and period != 4 notes from metric/harmony statistics; exclude word N.
- Popular = the design's gate (see recipe_spec), roughly: used by many performers (e.g. >= 15-20 of 78) and many tunes (>= 30) and >= 2 eras.
- Report numbers you actually computed. Show your key query or code snippet per finding.
TOOLS: Python C:/Users/두성시스템컴퓨터/AppData/Local/Programs/Python/Python312/python.exe -I -X utf8 <script>. Open the DB read-only: sqlite3.connect('file:'+path+'?mode=ro', uri=True). Write temp scripts ONLY under C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-analysis/<your topic>/ . Do NOT modify repo files, do not commit.
OUTPUT LANGUAGE: Korean for titles, claims and jam_use (short, concrete; numbers first); code/ids may stay English.
`

const FIND_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title_ko: { type: 'string' },
          claim_ko: { type: 'string' },
          evidence: { type: 'string', description: 'computed numbers incl. n, performers, tunes, eras, top performer share' },
          contexts: { type: 'string', description: 'where more/less often: lifts with performer consistency; confounds checked' },
          jam_use_ko: { type: 'string', description: 'concrete rule or probability table the jam partner could follow' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          caveats: { type: 'string' },
          query: { type: 'string' },
        },
        required: ['id', 'title_ko', 'claim_ko', 'evidence', 'contexts', 'jam_use_ko', 'confidence', 'caveats', 'query'],
      },
    },
    tables_md: { type: 'string', description: 'the 2-5 most useful tables in markdown with Korean labels' },
    new_indicator_ideas: {
      type: 'array',
      items: { type: 'object', properties: { id: { type: 'string' }, name_ko: { type: 'string' }, why: { type: 'string' }, definition: { type: 'string' } }, required: ['id', 'name_ko', 'why', 'definition'] },
    },
    data_issues: { type: 'string', description: 'anything in lines.db that looked wrong or suspicious' },
  },
  required: ['topic', 'findings', 'tables_md', 'new_indicator_ideas', 'data_issues'],
}

const TOPICS = [
  { key: 'words', title: '뼈대 낱말 다섯의 쓰는 자리', ask: `For each skeleton word (L on/push, S, C, A, H, and residual T, O) and direction: where is it more/less frequent? Contexts: chord_job / cad_role, btc and since_change buckets, slot/beat_pos, position in phrase (ph_pos, ph_quint, head/tail), tempo band, era, reg_zone, prev_move, prev_tok1/prev_tok2. Build the word "grammar": P(word+dir | prev two tokens) and how much harmony/position/register shift it (with performer consistency). Answer: what minimal set of conditional rules would make a chord-tone-based jam partner choose words like real players? Also check how often a phrase is just landings and steps (simplest lines) vs heavy C/A use, per era and tempo.` },
  { key: 'paths', title: '착지 사이 길 레시피', ask: `Recipe families F1 (landing path token string) and F4 (path + landing degrees La→Lb + target chord job): list the POPULAR recipes passing the gate with their coverage; for each top recipe give its usage conditions (chord change between or not, target chord_job/cad_role, btc of the target, beat position of Lb, tempo band, era, phrase position: first/last path), its typical degrees (land_a_rel → land_b_rel), interval iv_land, rhythm signatures (rhythm_sig) and what usually comes before/after (prev_key/next_key). Also approach types (notes.approach) by context incl. chord changes. Answer: a ranked 'recipe card' list (top ~25) each with: name in Korean (e.g. '위에서 스케일로 내려앉기'), shape, where to use, how often, how widely.` },
  { key: 'breath', title: '호흡: 말 · 쉼 · 문단', ask: `The user's complaint: the current jam partner 'uses small words anywhere, no breath control'. Measure breath precisely on native phrases and aseg segments: phrase length (s, beats, notes) by tempo; rests (seconds vs beats by tempo; note real players keep similar seconds); paragraphs (long breaths: where they fall in form/chorus/section, what precedes/follows, length of paragraphs in phrases/seconds/bars, role of first/mid/last phrases: length, register, end degree); short-phrase runs (P(short|short)), question-answer/echo (idea_class rep#/seq, start_run, iv5_sim) and how they relate to rest lengths; restart hazard (when does the next phrase start after r beats, conditioned on previous phrase length and tempo); phrase start/end slots relative to bars and chord changes (start_vs_change, end_vs_change, pickups); in_breath by form position. Answer: a concrete BREATH PLANNER spec the jam partner can follow (how long to play, how long to rest, when to group short phrases, where to put long breaths, how phrase starts/ends are placed), with numbers per tempo band.` },
  { key: 'harmony', title: '화성 흐름 · 착지 도수 · 텐션', ask: `Use chord_job, cad_role, dom_target, chord_dur, btc, rn_key/rn_local, unit_type/unit_pos, change_arrival, units seg='cross'. Questions: which degrees do landings take per chord job (and at chord changes vs inside a chord, strong vs weak beats, phrase-final); what is the first note after a chord change (span_first) per left_job; guide-tone motion and common crossings (cross keys) at V→I, ii→V, subV; tension palette (tone_class, chord_rel) on dominants by dom_target and era (altered b9 #9 #11 b13 vs natural 9 13), on minor and major chords; anticipations of chord changes (pushes) and what pitches they take; how much the local key (rn_local) explains vs the chord. Answer: per chord situation, a 'target & color' table the jam partner can use (which degrees to land on with what probability, which tensions to allow where), noting era dialects.` },
  { key: 'rhythm', title: '리듬 · 박', ask: `Use beat_class, beat_cell, sub_group/prev_group/run_len, slot, beat_pos, ioi_snap/ioi12, dur_beats, sync, dens_w2/nps2s, rhythm_sig of paths, art. Questions: subdivision mix by tempo band and feel; how triplet/16th beats are inserted into 8th lines (run lengths, transitions); which beat cells are popular per tempo; syncopation/ties (where, how often, into which beats, especially bar lines and chord changes); density dynamics within phrases (start/middle/end) and between phrases; note length patterns (long notes where: phrase ends, landings); 4-note rhythm signatures that are popular. Answer: a 'rhythm grammar' the jam partner can follow per tempo band (cells and transition probabilities, where to tie/anticipate, where to put long notes), separate from the pitch words.` },
  { key: 'newwords', title: '새 낱말 후보 (조합 낱말)', ask: `Find candidate NEW WORDS built from the skeleton words that many players use: mine frequent multi-note patterns (3-7 notes) using pitch intervals + chord degrees + rhythm, e.g. arpeggio runs 1-3-5-7 up / 3-5-7-9 / inversions (3-5-7-1, 5-7-1-3...), triplet sequences (repeating 3-note cells transposed), 4-note digital patterns (1-2-3-5, 5-3-2-1), enclosures (above-below-target, double chromatic), bebop scale descents with chromatic passing tone, turns, approach + arpeggio combos, pickup figures into downbeats. For each candidate: definition, breadth (performers/tunes/eras), coverage, where it is used (chord job, beat position, phrase position, tempo, era), and which skeleton words it is made of (e.g. 'A+ A+ A+' with degrees 1-3-5-7). Specifically test the user's examples: triplet sequence, 1357 up, 3571 up and other inversions. Also examine residual T and O notes: what do they usually do. Answer: a short ranked list of candidate words that pass the popularity gate AND have clear usage contexts (only those can be added), plus ones that look popular but have no clear usage (do not add yet).` },
  { key: 'appwords', title: '지금 앱 단어 확인', ask: `The current engine js/jam.js has many words/habits (look for HABITS, CELLS, PICKUPS, ENDINGS, SECDOMS, KEYLICKS, CHROMS, PEDALS, CLICHES, BORROWS, REL2S, FINALS, SWINGW, MUSEUM, MUSEUM_KINDS). List them (id, Korean name, shape) and check each against the real data in lines.db: is that shape used by many performers (breadth), how often, in which contexts (does the app use it where real players use it - e.g. pickups into bar downbeats, endings at phrase ends, secondary dominant licks on V/x chords)? Classify each app word: keep (popular + clear context), keep-but-restrict-context, merge (duplicate of a skeleton combination), or drop (not used by real players / no clear context). Do not edit code; report only.` },
]

const VER_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          verdict: { type: 'string', enum: ['confirmed', 'weakened', 'refuted'] },
          note: { type: 'string', description: 'what you re-computed and what you found (numbers)' },
          corrected: { type: 'string', description: 'corrected claim/numbers if weakened or refuted, else empty' },
        },
        required: ['id', 'verdict', 'note', 'corrected'],
      },
    },
    missed: { type: 'string', description: 'important things in this topic the analyst missed (with numbers if computed)' },
  },
  required: ['verdicts', 'missed'],
}

const results = await pipeline(
  TOPICS,
  (T) => agent(`${BASE}\nYOUR TOPIC: ${T.title}\n${T.ask}\nReturn 6-15 findings, most important first. Every finding needs computed numbers with breadth and a concrete jam_use_ko.`, { label: `analyze:${T.key}`, phase: 'Analyze', schema: FIND_SCHEMA }),
  (res, T) => res && agent(`${BASE}\nYou are a skeptical VERIFIER for the topic "${T.title}". For EACH finding below, independently re-compute the key numbers from lines.db (do not trust the analyst's query; write your own), and try to refute it: performer concentration (does one performer or one era/tempo drive it?), confounds (era, tempo band, instrument, tonality type), small n, wrong definitions or joins (e.g. period != 4, NC, FREE solos, aseg vs native mix-ups, double counting overlapping windows), in-sample overfitting, and whether the jam_use actually follows from the evidence. Default to 'weakened' if you cannot reproduce within ~15% relative. Also list important things the analyst missed.\n\nFINDINGS:\n${JSON.stringify(res.findings)}`, { label: `verify:${T.key}`, phase: 'Verify', schema: VER_SCHEMA })
    .then((v) => ({ topic: T, res, ver: v }), (e) => ({ topic: T, res, ver: null, err: String(e) })),
)
const ok = results.filter(Boolean)
log(`analysts done: ${ok.length}/${TOPICS.length} · findings: ${ok.reduce((n, r) => n + ((r.res && r.res.findings.length) || 0), 0)}`)

phase('Synthesize')
const book = await agent(`${BASE}\nYou are the editor of the first RECIPE BOOK (레시피 책 v0) for docs/lines.md. Below are seven analysts' findings with an independent verifier's verdicts. Use ONLY confirmed findings at full strength; include weakened ones with corrected numbers and a note; drop refuted ones (list them briefly at the end as '확인 안 된 것'). Write in Korean, concise, numbers first, organised by the user's four steps: (1) 배울 라인 (what data), (2) 쪼개기 (the five skeleton words and how lines decompose; coverage), (3) 지표 (which indicators turned out to matter most for each decision; which did not), (4) 왜 · 어디에 (recipe cards with usage conditions: words grammar, landing-path recipes, harmony targets & colors, rhythm grammar, breath planner, candidate new words that passed the gate, verdicts on current app words). Then a section '새 잼 파트너에 먼저 넣을 것 (차례)' : a prioritized build order for a new engine that starts as 'a friend who plays chord tones well' and adds only proven pieces, each with the exact rule/table to implement and how to check it against real data with the same indicators. Then '더 만들 지표' (new indicator ideas worth adding, deduplicated). Use markdown tables where helpful. Do not invent numbers.\n\nMATERIAL:\n${JSON.stringify(ok.map((r) => ({ topic: r.topic.title, findings: r.res && r.res.findings, tables_md: r.res && r.res.tables_md, new_indicator_ideas: r.res && r.res.new_indicator_ideas, data_issues: r.res && r.res.data_issues, verdicts: r.ver && r.ver.verdicts, missed: r.ver && r.ver.missed })))}`, { label: 'synthesize:book', phase: 'Synthesize' })

return { book, results: ok.map((r) => ({ topic: r.topic.key, findings: r.res && r.res.findings, tables_md: r.res && r.res.tables_md, new_indicator_ideas: r.res && r.res.new_indicator_ideas, data_issues: r.res && r.res.data_issues, verdicts: r.ver && r.ver.verdicts, missed: r.ver && r.ver.missed, err: r.err || null })) }
