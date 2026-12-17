export const meta = {
  name: 'lines-recipe-analysis-wave3',
  description: 'Third fan-out: recipe card data, era dialects, ballads, blues, solo story arc, and an offline test of how much each recipe layer closes the gap to real',
  phases: [
    { title: 'Analyze', detail: 'six analysts' },
    { title: 'Verify', detail: 'one skeptical verifier per analyst' },
    { title: 'Synthesize', detail: 'recipe book part 3' },
  ],
}

const BASE = `
CONTEXT: A guitar-solo practice app has a "jam partner" that improvises jazz lines. We restarted how it learns (docs/lines.md in c:/Users/두성시스템컴퓨터/Desktop/app): decompose real lines into FEW skeleton words, record rich context INDICATORS, find POPULAR RECIPES (used by many performers across many tunes), and explain WHERE/WHY each is used so a NEW jam partner (starting as 'a friend who plays chord tones well') can use them. The user's complaint about the current partner: "like someone who just learned small words and uses them anywhere, with no breath control". Today we only analyse (no engine changes).

DATABASES (read-only; open with sqlite3.connect('file:'+path+'?mode=ro', uri=True)):
- REAL v2: c:/Users/두성시스템컴퓨터/Desktop/app/00 STUDY/lines_v2.db  (Weimar Jazz Database: 456 solos, 78 performers, 200,809 notes; almost all horns). Use THIS file (not lines.db, which is an older version another job is reading).
- APP: c:/Users/두성시스템컴퓨터/Desktop/app/00 STUDY/app.db  (the current jam partner in performer mode: 5 songs × 8 seeds = 40 'solos', same tables and indicators; solo_id ≥ 1000000; app-only note columns app_kind/app_wd/app_strong/app_mode/app_role/app_phrase). App note durations include the guitar 'ring' (the user chose to keep it), so compare rests by onset gaps (onset_gap_before_b) and do not treat articulation/duration differences as errors.
- MIDI: c:/Users/두성시스템컴퓨터/Desktop/app/00 STUDY/midi.db  (88 arranger-written solo tracks from band-arrangement MIDI files incl. 15 guitar solos; chords inferred per half bar so chord-dependent numbers are noisy; phrases = silence segments; performer = arranger). Use only as a side check for guitar.
Same schema in all three (inspect pragma table_info and the 'indicators' table): solos, spans (chord_job, cad_role, chord_dur, next_motion, dom_target, unit_type/unit_pos, rn_key, rn_local, prev_family/prev_job/came_by, next_family/next_len/next_job/next2_family, span_notes/has1/has3/has5/has7/has37), beats (chord family, section/bar_in_section, rel_chorus, phase4/8/12, form_tail, beat_class/beat_cell, sub_group/prev_group/run_len, dens_w2/nps2s, change_arrival/anticipated_pc, in_breath, rest_elapsed_b/s/rest_prev_len, land_beat, chg_next4/chg_next8, inner_change/inner_kind, win_id/win_dens/win_level/win_change/win_pitch/win_pitch_move, bar_range/bar2_range), notes (slot, beat_pos, btc/btc_b, since_b, ioi_*, dur_beats, sync, chord_rel, tone_class, word/wdir/wsub/tok (skeleton words L/S/C/A/H + residual T/O, N), chord_rel_push, rest_after/rest_ioi, approach, land_rel, span_first, left_job, iv_prev, run_len, reg_zone/reg_rel, prev_move/move_next, ph_*, prev_tok1/2, next_tok1/2, next_land_rel, deg_key/deg_local, lp, art, idea_main_n/idea_sub_n/idea_ref_n/idea_pos_n = the expert IDEA unit each note belongs to (Weimar only: lick/line(line_d/line_a/line_w...)/melody/rhythm/expressive/theme/quote...), g_string/g_fret/g_oct = a rough guitar fingering (min hand movement, standard tuning, octave shifted into guitar range)), phrases (seg native/aseg; length, gaps, long_breath_before, para_id/para_len/para_role, idx_in_para/para_elapsed_s, prev_len_b/prev_short/short_run, next_gap_b/prev_class, start_*/end_*, idea_class, echo, arc, range_st, start_jump, intra_rests, fret_shifts/fret_span/fret_box0 = rough guitar position shifts per phrase (4-fret hand window)), paragraphs, units (seg path: landing paths with key, reuse_gap, reuse_gap_s, recent10, prev_key/next_key...; seg idea; seg cross).
Also available: c:/Users/두성시스템컴퓨터/Desktop/app/tools/lines/compare.py (app vs real; run: python -I -X utf8 tools/lines/compare.py --real "00 STUDY/lines_v2.db") and the design spec C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines/design.json (synthesize.recipe_spec, breath_spec, skeleton_words, data_semantics, catalog).
RULES FOR EVIDENCE: performer-balanced breadth (report n, distinct performers of 78, tunes (tune_family is better than compid), eras, top performer share; prefer per-performer rates); context lift with performer consistency; check confounds (era, tempo band, instrument, tonality); exclude FREE solos, period != 4, form_tail beats and word N where relevant. For app vs real, match the reference to the app songs (feel SWING, era bebop/mainstream/modern, same tempo_band5, blues vs not) and normalise repertoire effects (e.g. per beat of a chord job, not share of events). Report numbers you actually computed, with your key query/code.
TOOLS: Python C:/Users/두성시스템컴퓨터/AppData/Local/Programs/Python/Python312/python.exe -I -X utf8 <script>. Temp files ONLY under C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/<topic>/. Do NOT modify repo files, do not commit.
OUTPUT LANGUAGE: Korean for titles, claims and jam_use (short, concrete, numbers first).
`

const FIND_SCHEMA = {
  type: 'object',
  properties: {
    topic: { type: 'string' },
    findings: { type: 'array', items: { type: 'object', properties: {
      id: { type: 'string' }, title_ko: { type: 'string' }, claim_ko: { type: 'string' }, evidence: { type: 'string' }, contexts: { type: 'string' },
      jam_use_ko: { type: 'string' }, app_gap: { type: 'string', description: 'how the current app differs on this (numbers), or empty' },
      confidence: { type: 'string', enum: ['high', 'medium', 'low'] }, caveats: { type: 'string' }, query: { type: 'string' } },
      required: ['id', 'title_ko', 'claim_ko', 'evidence', 'contexts', 'jam_use_ko', 'app_gap', 'confidence', 'caveats', 'query'] } },
    tables_md: { type: 'string' },
    new_indicator_ideas: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, name_ko: { type: 'string' }, why: { type: 'string' }, definition: { type: 'string' } }, required: ['id', 'name_ko', 'why', 'definition'] } },
    data_issues: { type: 'string' },
  },
  required: ['topic', 'findings', 'tables_md', 'new_indicator_ideas', 'data_issues'],
}
const VER_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, verdict: { type: 'string', enum: ['confirmed', 'weakened', 'refuted'] }, note: { type: 'string' }, corrected: { type: 'string' } }, required: ['id', 'verdict', 'note', 'corrected'] } },
    missed: { type: 'string' },
  },
  required: ['verdicts', 'missed'],
}

const TOPICS = [
  {
    "key": "cards",
    "title": "레시피 카드 데이터 (상황마다 쓰는 법)",
    "ask": "Build the RECIPE CARD DATA a new engine could read later (do not touch the app): for every POPULAR recipe of families F1 (landing path token string), F2 (word 3-/4-grams, fine and coarse), F4 (path + landing degrees + target chord job), approach types, and change crossings, compute breadth (n, performers, tune_family count, eras, top performer share) and a context profile over the 상황 indicators only (tempo_band5, era, cad_role/chord_job, btc_b, beat_pos of the landing, phrase position, prev_tok1, reg_zone): rate per opportunity and lift with performer consistency (eligible performers with lift > 1). Write the data to C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/cards/recipes.json (one object per recipe: family, key, breadth, base rate, top lifts with consistency, a Korean name you give it) and report its size and the 20 most useful cards (clear context + wide breadth) in Korean. Also give a backoff order of context keys that keeps most lookups above 15 performers."
  },
  {
    "key": "dialects",
    "title": "시대 말투 (스윙 ↔ 비밥 ↔ 모던)",
    "ask": "The app offers [말투: 비밥 | 스윙]. Compare eras (early = swing era/trad, bebop, mainstream = hardbop+cool, modern = postbop+fusion) on the main indicators while controlling tempo band (and feel): skeleton word mix, landing paths, approach types, landing degrees per chord job, tension palette (ALT/T/AV), breath (phrase/rest seconds, long breaths, paragraph size), rhythm (beat classes, pushes, long notes), register and range. Report only differences that hold within tempo bands and across most performers of each era (performer-balanced, with counts). Answer: a dialect table of what to switch when the user picks 스윙 vs 비밥 (and what a 모던 voice would add)."
  },
  {
    "key": "ballad",
    "title": "발라드 (느린 곡)",
    "ask": "Slow tempos (tempo_band5 slow < 90 bpm, plus feel BALLAD; about 47 solos, 28 performers): how do real players phrase ballads? Double-time passages (16th/sextuplet runs: where they start/stop relative to phrase and form, how long), breath (seconds), long notes and their degrees, landing rate per beat, pushes, tension palette, register arc, paragraphing. Compare with medium tempos to show what is ballad-specific. Compare with the app at a slow tempo: run 'node tools/lines/appdump.js' with env SEEDS=8 BPM=70 OUT=C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/ballad/app70.json, then 'python -I -X utf8 tools/lines/build.py --app C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/ballad/app70.json --run app70 --out C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/ballad/app70.db' and 'python -I -X utf8 tools/lines/compare.py --app C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/ballad/app70.db --real \"00 STUDY/lines_v2.db\"' (outputs only in your scratch folder; run from c:/Users/두성시스템컴퓨터/Desktop/app). Answer: a ballad recipe sheet with numbers."
  },
  {
    "key": "blues",
    "title": "블루스",
    "ask": "Blues tunes (tune_family 'blues' / tonality BLUES; about 97 solos): blues vocabulary in the skeleton frame: blue notes (b3/#9 over I7, the key's b7 over IV7, b5), where they land (beat position, chord, phrase position), typical landing paths and approach types on I7/IV7/V7, the 12-bar breath map (breaths at bars 4/8/12, phrase starts at bars 1/5/9), turnaround behaviour (bars 11-12), call-and-response/echo use (idea_class) compared with non-blues tunes, era differences. Compare the app's blues song (app.db, solos whose title is 'blues'). Answer: a blues recipe sheet."
  },
  {
    "key": "arc",
    "title": "솔로 전체의 이야기 (바퀴를 넘는 흐름)",
    "ask": "Story across a whole solo: how do density, rhythm level (win_level), register (win_pitch), range, loudness (lp), phrase/rest lengths, long-breath rate, tension/outside rate and echo use evolve over choruses and over normalized solo time (deciles), for solos with >= 3 choruses, performer-balanced, by tempo band? Identify common story shapes (build-up, early peak, wave ...) by clustering per-solo trajectories, with their shares and where the peak sits relative to chorus boundaries; how solos start (first phrase: register, length, density) and end (last chorus). Compare with the app's performer-mode stories (app.db; its plan comes from arrange.js planStory: mountain / build / hot-from-start / wave). Answer: story templates with numbers, and how the app's plans differ."
  },
  {
    "key": "simulate",
    "title": "레시피를 쓰면 얼마나 가까워지나 (따로 만든 시험 생성기)",
    "ask": "Write an OFFLINE Python test generator in your scratch folder C:/Users/두성시스템컴퓨터/AppData/Local/Temp/claude/257e5c67714b2511/ecbfce53-8c86-4814-9673-1cc821b7798c/scratchpad/lines-wave3/simulate/ (do NOT touch the app or any repo file) that improvises lines over the app's 5 song charts (read c:/Users/두성시스템컴퓨터/Desktop/app/00 STUDY/app.json 'songs': chart per beat with sym/root/quality/tones, key, bpm, W) and writes takes in the same JSON layout as tools/lines/appdump.js output ({meta, songs (copy them), takes: [{song, seed, beats, phrases: [{role, mode, notes: [{t, d, p, strong, kind, wd}]}]}]}), so it can be measured with the same pipeline: python -I -X utf8 tools/lines/build.py --app <json> --run <name> --out <scratch db>, then python -I -X utf8 tools/lines/compare.py --app <scratch db> --real \"00 STUDY/lines_v2.db\" (run from c:/Users/두성시스템컴퓨터/Desktop/app). Build LAYERS and measure each with 8 seeds per song: V0 'chord-tone friend' (on-beat chord tones, scale steps between, fixed 2-bar phrases, fixed rests); V1 = V0 + breath planner from the real data (phrase and rest lengths in SECONDS per tempo band, breaths in the 4th bar of 4-bar groups, short-phrase clustering, long breaths about 10% with paragraphs of about 3 phrases); V2 = V1 + skeleton word grammar P(word+dir | previous 2 tokens, tempo band) estimated from lines_v2.db, with landing degrees per chord job; V3 = V2 + phrase starts off the beat / pickups and push landings at the real rates; V4 = V3 + popular landing-path recipes. Report the key TVD/median gaps from compare.py for each layer versus the current app (00 STUDY/app.db), i.e. which layer closes which gap. Keep the generator simple and documented; this is evidence for designing the new engine at home, not the engine itself."
  }
]

const results = await pipeline(
  TOPICS,
  (T) => agent(`${BASE}\nYOUR TOPIC: ${T.title}\n${T.ask}\nReturn 6-15 findings, most important first, each with computed numbers, breadth, jam_use_ko and app_gap.`, { label: `analyze:${T.key}`, phase: 'Analyze', schema: FIND_SCHEMA }),
  (res, T) => res && agent(`${BASE}\nYou are a skeptical VERIFIER for "${T.title}". For EACH finding, independently re-compute the key numbers (write your own queries) and try to refute it: performer/era/tempo concentration, confounds, small n, wrong joins/definitions (period != 4, NC, FREE, form_tail, aseg vs native, overlapping windows), repertoire effects in app comparisons, and whether jam_use follows from evidence. Default to 'weakened' if you cannot reproduce within ~15% relative. Also list what the analyst missed.\n\nFINDINGS:\n${JSON.stringify(res.findings)}`, { label: `verify:${T.key}`, phase: 'Verify', schema: VER_SCHEMA })
    .then((v) => ({ topic: T, res, ver: v }), (e) => ({ topic: T, res, ver: null, err: String(e) })),
)
const ok = results.filter(Boolean)
log(`wave3 analysts done: ${ok.length}/${TOPICS.length}`)
phase('Synthesize')
const book = await agent(`${BASE}\nYou are the editor of RECIPE BOOK part 3 (레시피 책 3부) for docs/lines.md. Use ONLY confirmed findings at full strength; weakened ones with corrected numbers and a note; list refuted ones briefly as '확인 안 된 것'. Korean, concise, numbers first. Sections: (1) 레시피 카드 데이터 (where the data file is, what is in it, the 20 most useful cards) (2) 시대 말투 표 (스윙 · 비밥 · 모던) (3) 발라드 레시피 (4) 블루스 레시피 (5) 솔로의 이야기 틀 (6) 시험 생성기: 층마다 실제에 얼마나 가까워지나 (table of gaps per layer) and what to build first (7) 더 만들 지표. Use markdown tables. Do not invent numbers.\n\nMATERIAL:\n${JSON.stringify(ok.map((r) => ({ topic: r.topic.title, findings: r.res && r.res.findings, tables_md: r.res && r.res.tables_md, new_indicator_ideas: r.res && r.res.new_indicator_ideas, data_issues: r.res && r.res.data_issues, verdicts: r.ver && r.ver.verdicts, missed: r.ver && r.ver.missed })))}`, { label: 'synthesize:book3', phase: 'Synthesize' })
return { book, results: ok.map((r) => ({ topic: r.topic.key, findings: r.res && r.res.findings, tables_md: r.res && r.res.tables_md, new_indicator_ideas: r.res && r.res.new_indicator_ideas, data_issues: r.res && r.res.data_issues, verdicts: r.ver && r.ver.verdicts, missed: r.ver && r.ver.missed, err: r.err || null })) }
