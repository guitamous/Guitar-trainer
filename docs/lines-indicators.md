# 레시피 공부: 지표 목록

`tools/lines/catalog.py`가 `00 STUDY/lines.db`와 `tools/lines/ind.py`에서 뽑아요 (손으로 고치지 않아요). 지표를 더하면 `build.py` → 이 도구를 다시 돌려요. 기획은 [lines.md](lines.md).

- 종류: **상황** = 잼 파트너가 고르기 전에 볼 수 있는 것 · **모양** = 친 것의 생김새 · **메타** = 곡 · 연주자 정보 (얼마나 널리 쓰나를 세는 데).
- 단계: solo(솔로) · span(코드 덩어리) · beat(박) · note(음) · phrase(말: native 전문가 프레이즈 · aseg 소리 쉼 단위) · unit(조각: path 착지 사이 길 · idea 전문가 생각 단위 · cross 코드 바뀜 건너기).
- 표 크기: 솔로 456 · 코드 덩어리 28933 · 박 132329 · 음 200809 · 말 22381 (native + aseg) · 조각 67912.

## 화성 흐름

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **코드의 일 (기능 · 해결)** `chord_job` | span · 상황 | `chord_job`, `cad_role` | `chord_job` 100% (ii→V 15% · I arrival 11% · V→I 11%)<br>`cad_role` 100% (V> 33% · ii> 18% · V~ 14%) | 앞뒤 코드로 정한다. 도미넌트(dom · b7 aug · 4도 위로 가는 b7 sus)가 4도 위로: 다음이 장 → V→I · 단 · 반감 → V→i · 도미넌트 → V→V · 그 밖 V→x. 반음 아래로 → subV→x · 5도 위로 → dom up5 · 그 밖 dom static. 단 · 반감이 4도 위 도미넌트로 → ii→V · iiø→V, 반음 아래 도미넌트로 → ii→subV. V→ · subV→에서 온 장 · 단 → I arrival · i arrival. 나머지 '<종류> other', NC, none. |
| **지금 코드 길이 (화성 리듬)** `chord_dur` | span · 상황 | `chord_dur`, `chord_dur_b`, `span_truncated` | `chord_dur` 100% (평균 4.57)<br>`chord_dur_b` 100% (2 42% · 4 38% · 8 10%)<br>`span_truncated` 100% (0 98% · 1 2%) | span(근음 · 종류가 같은 박들)의 박 수. 칸: 1 · 2 · 3 · 4 · 5-7 · 8 · 9-15 · 16+. 솔로의 마지막 span은 잘린 것(truncated). |
| **다음 코드로 근음 움직임** `next_motion` | span · 상황 | `next_motion` | `next_motion` 100% (down5 50% · down½ 10% · up5 7%) | (다음 span 근음 - 지금 근음) mod 12 → same · up½ · up2 · upm3 · upM3 · down5 · tritone · up5 · downM3 · downm3 · down2 · down½. NC · none · 솔로 끝은 none. |
| **도미넌트가 가는 곳** `dom_target` | span · 상황 | `dom_target` | `dom_target` 46% (none 29% · dom 27% · maj 24%) | 도미넌트처럼 구는 span만: 4도 위 · 반음 아래로 가는 코드의 갈래 maj · min(반감 포함) · dom(이어지는 도미넌트) · none(머묾 · 그 밖). |
| **투파이브 · 턴어라운드 안 자리** `cadence_unit` | span · 상황 | `unit_type`, `unit_pos`, `unit_id`, `turnaround_pos` | `unit_type` 58% (ii-V-I 39% · V-I 22% · ii-V-i 17%)<br>`unit_pos` 58% (V 44% · ii 31% · I 26%)<br>`unit_id` 58% (평균 18.57) | 잇단 span을 묶는다: ii→V · iiø→V 다음이 V→I면 'ii-V-I', V→i면 'ii-V-i', V→V면 'ii-V→dom', 그 밖 'ii-V unresolved'. ii 없는 V→I · V→i는 'V-I'. unit_pos = ii · V · I. 턴어라운드(장조, 곡 키 기준): I 또는 iii → VI(m · 7) → II(m · 7) → V(7 · sus) = 1 · 2 · 3 · 4. |
| **지금 코드 종류 (단일 코드)** `chord_family` | beat · 상황 | `chord_raw`, `root`, `qual`, `sev`, `family`, `ext`, `bass`, `span_id` | `chord_raw` 100% (평균 0.00)<br>`root` 94% (5 16% · 10 14% · 0 13%)<br>`qual` 94% (dom 42% · min 31% · maj 19%) | 박 줄의 코드(이어 받기)를 wj.parse_chord로: 근음 pc · 종류 maj · dom · min · hdim · dim · aug · sus · 7도(sev) · 적힌 텐션(ext) · 베이스. NC · none(첫 코드 앞). |
| **다음 코드까지 남은 박** `btc` | note · 상황 | `btc`, `btc_b`, `since_change`, `since_b` | `btc` 100% (평균 25.19)<br>`btc_b` 100% (>4 23% · <=4 23% · <=2 22%)<br>`since_change` 100% (평균 25.49) | btc = span 끝 박 - t. 칸 ≤0.5 · ≤1 · ≤2 · ≤4 · >4, 솔로의 마지막 span은 'end'. since_change = t - span 첫 박, 칸 0-0.5 · 0.5-1 · 1-2 · 2-3 · 3-4 · 4-8 · 8+. |
| **앞 코드에서 온 길** `prev_span` | span · 상황 | `prev_family`, `prev_job`, `came_by` | `prev_family` 98% (dom 46% · min 27% · maj 17%)<br>`prev_job` 98% (ii→V 15% · I arrival 11% · V→I 11%)<br>`came_by` 98% (down5 51% · down½ 10% · up5 7%) | 검수: 화성 흐름은 앞뒤로 본다. prev_family = 앞 코드 종류 · prev_job = 앞 코드의 일 · came_by = 앞 근음에서 지금 근음으로 움직임 (down5 = 4도 위로 풀려 옴 · down½ …). |
| **앞으로 올 코드** `lookahead` | span · 상황 | `next_family`, `next_len`, `next_job`, `next2_family` | `next_family` 98% (dom 46% · min 27% · maj 17%)<br>`next_len` 98% (평균 4.29)<br>`next_job` 98% (ii→V 15% · I arrival 11% · V→I 11%) | next_family · next_len (다음 코드 박 수) · next_job · next2_family (그다음 코드). |
| **앞 4 · 8박의 코드 바뀜** `lookahead_beat` | beat · 상황 | `chg_next4`, `chg_next8` | `chg_next4` 100% (1 46% · 0 35% · 2 18%)<br>`chg_next8` 100% (2 29% · 1 23% · 0 23%) | 박마다 앞으로 4박 · 8박 안에 코드가 몇 번 바뀌나 (바뀜 빽빽함). |
| **같은 코드 안 속음 움직임** `inner_line` | beat · 상황 | `inner_change`, `inner_kind` | `inner_change` 100% (0 100% · 1 0%)<br>`inner_kind` 0% (sev 59% · bass 20% · ext 14%) | 검수: 근음 · 종류는 그대로인데 코드 글이 바뀐 박 (7도 · 텐션 · 베이스만 바뀜: 라인 클리셰 · 베이스 내려가기). inner_kind = sev · ext · bass (여럿이면 쉼표). |

## 키 안에서

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **키 대비 몇 도 화음 (곡 키)** `rn_key` | span · 상황 | `rn_key`, `diatonic` | `rn_key` 94% (평균 0.00)<br>`diatonic` 94% (1 50% · 0 50%) | wj.roman(코드, 곡 키): 근음이 곡 으뜸음에서 몇 도 + 종류 표시. 키가 없거나 chrom이면 NULL. diatonic = 그 조의 다이아토닉 코드인가 (장조: I ii iii IV V vi viiø, 단조: i iiø bIII iv IV v V bVI bVII viio). |
| **지역 키 대비 몇 도 (토니시제이션)** `rn_local` | span · 상황 | `local_tonic_rel`, `local_mode`, `local_src`, `rn_local` | `local_tonic_rel` 95% (0 68% · 2 12% · 5 4%)<br>`local_mode` 96% (major 67% · minor 33%)<br>`local_src` 96% (cadence 54% · tune 26% · carry 20%) | span마다 지역 으뜸음: 뒤에서부터 — I · i arrival은 자기 근음 · 장단, V→ · subV→ span과 그 ii는 풀려 가는 코드의 지역 으뜸음 (V→V 사슬은 첫 장 · 단 도착까지). 앞에서부터 — 정해지지 않은 span은 앞 지역 키에 다이아토닉이면 이어 받고, 아니면 곡 키. local_tonic_rel = 곡 으뜸음에서 몇 반음 · local_src = cadence · carry · tune. |
| **키 안 음 도수** `deg_key` | note · 모양 | `deg_key`, `deg_local` | `deg_key` 91% (0 13% · 7 13% · 5 10%)<br>`deg_local` 92% (7 13% · 0 12% · 5 10%) | deg_key = (음 - 곡 으뜸음) mod 12 · deg_local = 지역 으뜸음(rn_local)에서. 키 없으면 NULL. |

## 곡

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **빠르기 띠** `tempo_band` | solo · 상황 | `bpm`, `tempo_band5`, `tempo_band3` | `bpm` 100% (평균 177.34)<br>`tempo_band5` 100% (up 26% · fast 25% · medium-up 24%)<br>`tempo_band3` 100% (fast 50% · mid 39% · slow 10%) | band5: slow <90 · medium 90-130 · medium-up 130-170 · fast 170-230 · up ≥230 (bpm = solo_info.avgtempo, 앱은 곡의 bpm). band3: slow <90 · mid 90-170 · fast >170. |
| **리듬 느낌** `feel` | solo · 상황 | `feel` | `feel` 100% (SWING 79% · TWOBEAT 7% · LATIN 6%) | solo_info.rhythmfeel → SWING · TWOBEAT · BALLAD · LATIN · FUNK, 섞인 값은 MIXED (앱: 곡의 느낌). |
| **조성 갈래** `tonality_type` | solo · 상황 | `tonality_type` | `tonality_type` 100% (FUNCTIONAL 63% · BLUES 21% · COLOR 8%) | composition_info.tonalitytype: FUNCTIONAL · BLUES · MODAL · COLOR · FREE. |
| **곡 틀** `form_type` | solo · 상황 | `form_type`, `form_raw`, `chorus_len_bars` | `form_type` 100% (other 34% · blues12 21% · AABA32 20%)<br>`form_raw` 100% (평균 0.00)<br>`chorus_len_bars` 100% (평균 37.91) | blues12 (template Blues 또는 BLUES) · rhythm (template에 Rhythm) · modal/open (form open 또는 MODAL · FREE) · AABA32 (A8A8B8A8) · ABAC32 (A8B8A8C8 · A16B16) · other. 바퀴 길이(마디)는 바퀴마다 마디 수의 가장 흔한 값. |
| **곡 키 · 장단** `key_mode` | solo · 상황 | `key_pc`, `key_mode` | `key_pc` 94% (5 19% · 10 19% · 0 14%)<br>`key_mode` 100% (major 75% · minor 16% · none 6%) | wj.parse_key(solo_info.key): maj · mix · blues → major, min · dor → minor, chrom → chrom, '' → none. |
| **형식 안 자리 (구간 · 마디)** `form_pos` | beat · 상황 | `section`, `section_bars`, `bar_in_section`, `section_last_bar`, `chorus_first_bar`, `chorus_last_bar`, `form_tail` | `section` 96% (A1 56% · B1 18% · A2 13%)<br>`section_bars` 96% (평균 34.59)<br>`bar_in_section` 96% (평균 16.78) | 구간 = beats.form 이어 받기 ('*' 떼고, 'I…'는 뺀다: 바퀴 0이면 인트로, 바퀴 1 넘어서면 솔로 뒤 꼬리). section_bars = 다음 표시까지 마디 수 · bar_in_section(0부터) · section_last_bar · chorus_first_bar · chorus_last_bar (꼬리 빼고 그 바퀴의 마지막 마디). 꼬리는 NULL. |
| **몇째 바퀴** `chorus_index` | beat · 상황 | `chorus_id`, `rel_chorus` | `chorus_id` 100% (평균 2.96)<br>`rel_chorus` 100% (1 34% · middle 32% · 2 11%) | beats.chorus_id (0 = 첫 바퀴 앞). rel_chorus: 꼬리 → tail · 0 → intro · 바퀴 셋 넘는 솔로에서 first · middle · last (last = chorus_count), 그 밖은 번호. |
| **곡의 화성 틀 (묶음)** `tune_family` | solo · 메타 | `tune_family`, `form_shape`, `form_bars` | `tune_family` 100% (평균 0.00)<br>`form_shape` 95% (AABA 32% · A 30% · AB 15%)<br>`form_bars` 95% (32 47% · 12 21% · 16 10%) | 검수: compid로 세면 블루스 97솔로 · 리듬 체인지 곡들이 다 다른 곡으로 세진다. blues (template Blues · BLUES) · rhythm (template에 Rhythm, 대소문자 무시) · modal (MODAL · FREE · open) · 그 밖은 'tune:compid'. form_shape = 형식 글자 모양(AABA · ABAC · AB · A …) · form_bars = 마디 합. |

## 리듬 · 박

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **4 · 8마디 묶음 안 자리** `hyper_phase` | beat · 상황 | `bar_in_chorus`, `phase4`, `phase8`, `phase12` | `bar_in_chorus` 96% (평균 24.44)<br>`phase4` 98% (3 25% · 0 25% · 2 25%)<br>`phase8` 59% (0 13% · 1 13% · 2 13%) | 바퀴 첫 마디부터 센 마디(bar_in_chorus). phase4 = mod 4 · phase8 = mod 8 (바퀴 길이 L이 8의 배수) · phase12 = 12마디 바퀴의 마디 번호. L은 form_grid (바퀴가 하나여도 바퀴 1의 마디 수 · 곡 형식으로). 첫 바퀴 앞은 (bar-1) mod 4, 꼬리는 NULL. chorus_len_src = L을 어디서 얻었나. |
| **박 쪼개기 갈래** `beat_class` | beat · 모양 | `beat_class`, `beat_cell`, `beat_onsets` | `beat_class` 100% (- 26% · E2 21% · Q 12%)<br>`beat_cell` 74% (평균 0.66)<br>`beat_onsets` 100% (2 33% · 0 26% · 1 25%) | 음이 있는 박마다 (division, 칸 집합): Q 1:{1} · E2 8분 둘 · Eoff 엇박 8분 하나 · LB 4:{2,4}(늦은 8분 짝) · T 셋잇단 셋 · t · T23 셋잇단 조각 · D 4:{1,4} · S1 4:{4} · S 그 밖 16분 · X 5 · 7 · 9연음 등. 음이 없는 박은 '-'. beat_cell = 박 안 음 자리 차례 ('1 &' · '1 t2 t3' · '1 e & a' …, 칸 밖은 '*', LB 박은 'LB'). |
| **앞 박 쪼개기 · 이어진 길이** `subdiv_run` | beat · 상황 | `sub_group`, `prev_group`, `run_len` | `sub_group` 100% (E 34% · - 26% · S 15%)<br>`prev_group` 80% (E 40% · S 16% · Q 11%)<br>`run_len` 80% (1 63% · 2 18% · 3 8%) | 박 쪼개기를 E(8분 · LB) · Q · T(셋잇단) · S(16분) · X · '-'(음 없음)로 묶고, 말 안에서 앞 박의 묶음(prev_group)과 지금 묶음이 몇 박째 이어지나(run_len). |
| **최근 음 빽빽함** `local_density` | beat · 상황 | `dens_w2`, `nps2s` | `dens_w2` 80% (4 24% · 3 18% · 2 16%)<br>`nps2s` 80% (평균 4.95) | 말 안 박에서: 앞 두 박의 같은 말 음 수(w) · 지난 2초의 초당 음 수. |
| **코드 바뀔 때 들어가는 법** `change_arrival` | beat · 모양 | `change_arrival`, `anticipated_pc` | `change_arrival` 17% (attacked 70% · anticipated 19% · delayed 6%)<br>`anticipated_pc` 3% (new 31% · both 23% · old 23%) | 말 안에서 코드가 바뀌는 박 k마다: attacked (k-0.03초 ~ k+0.25박에 음이 시작) · anticipated (k 앞 반 박 안에 시작한 음이 k를 0.1박 넘게 울림) · delayed (새 코드의 첫 음이 첫 박 안 늦게) · held earlier · silent. 당겨 친 음은 새 코드만의 코드톤 · 둘 다 · 옛 코드만 · 둘 다 아님. |
| **박 안 자리** `slot_in_beat` | note · 모양 | `slot`, `slot3` | `slot` 100% (on 32% · & 28% · a 9%)<br>`slot3` 100% (other 40% · on 32% · & 28%) | 느낀 자리 f로: on(첫 칸) · & (0.5, 3:3 · 6:5 스윙 표기 포함) · T2 (1/3) · T3 (2/3) · e (1/4) · a (3/4) · x6 (1/6 · 5/6) · x. LB 박(4:{2,4})의 음은 'LB'. slot3 = on · & · other. |
| **마디 안 박 자리 (박 세기)** `beat_pos` | note · 상황 | `beat_pos`, `beat_w` | `beat_pos` 97% (2& 13% · 4& 13% · 3 12%)<br>`beat_w` 97% (0 51% · 1 24% · 3 13%) | period가 4인 음만: 반 박 번호 '1' '1&' … '4&', 세기 3(1박) · 2(3박) · 1(2 · 4박) · 0(엇박). period 3은 1박만 셈. 그 밖 period는 NULL. |
| **음 사이 시간 (ms · 박)** `ioi` | note · 모양 | `ioi_ms`, `ioi_b`, `ioi_snap`, `ioi12` | `ioi_ms` 94% (평균 168.16)<br>`ioi_b` 94% (평균 0.49)<br>`ioi_snap` 87% (0.5 39% · 0.25 21% · 0.333 11%) | 같은 말 안 다음 음까지: ms(시작 차이) · 박(t 차이) · 표준 값(1/8 · 1/6 · 1/5 · 1/4 · 1/3 · 1/2 · 2/3 · 3/4 · 1 · 1.5 · 2에서 ±0.03 안이면 그 값) · 12분의 1박 단위(24에서 자름). |
| **음 길이 (박) · 머묾 표시** `note_len` | note · 모양 | `dur_beats`, `hold`, `len_class` | `dur_beats` 100% (평균 0.42)<br>`hold` 100% (0 95% · 1 5%)<br>`len_class` 100% (0.25-0.5 45% · <0.25 32% · 0.5-1 19%) | dur_beats = duration / beatdur. hold = 1박 넘게(뼈대의 '~'). 칸 <0.25 · 0.25-0.5 · 0.5-1 · 1-2 · 2+. |
| **당김음 (박 넘어 끌기)** `syncopation` | note · 모양 | `sync`, `sync_beat` | `sync` 39% (next attacked 54% · rest 26% · tied 19%)<br>`sync_beat` 39% (2/4 48% · 3 26% · 1 26%) | 박 뒤쪽 자리(&, T3, a)의 음 (period 4, 말 안, LB 박 아님): tied (다음 박 머리를 0.1박 넘게 울리고 그 둘레에 음이 없음) · next attacked · rest. 넘는 박: 1 · 3 · 2/4. |
| **4마디 리듬 단계 · 음역 창** `level_window` | beat · 모양 | `win_id`, `win_dens`, `win_level`, `win_change`, `win_pitch`, `win_pitch_move` | `win_id` 98% (평균 18.07)<br>`win_dens` 98% (평균 1.53)<br>`win_level` 97% (E 64% · S 15% · Q 10%) | 검수: 바퀴 첫 마디부터 4마디씩 묶은 창마다: win_dens = 박마다 음 수 · win_level = 음이 있는 박의 쪼개기 묶음 가운데 가장 흔한 것(Q · E · T · S · X) · win_change = 앞 창보다 up · same · down · win_pitch = 창의 가운데 음 · win_pitch_move = 앞 창보다 몇 반음 (앱의 판이 4마디마다 리듬 · 음역을 정하는 것과 견줄 잣대). |

## 앞뒤 · 호흡

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **박이 숨 안인가 · 쉰 시간** `in_breath` | beat · 상황 | `in_breath`, `rest_elapsed_b`, `rest_elapsed_s`, `rest_prev_len` | `in_breath` 100% (0 81% · 1 19%)<br>`rest_elapsed_b` 19% (평균 1.50)<br>`rest_elapsed_s` 19% (평균 0.46) | in_breath = 박의 가운데가 말과 말 사이 쉼 안에 있나. rest_elapsed = 쉼 안의 박에서 앞 말 소리가 끝난 뒤 지난 시간(박 · 초)과 앞 말 길이 칸(<4 · 4-12 · ≥12박). |
| **말 안 음 자리** `note_phrase_pos` | note · 상황 | `ph_idx`, `ph_ridx`, `ph_pos`, `ph_decile`, `ph_hbt` | `ph_idx` 100% (평균 15.14)<br>`ph_ridx` 100% (평균 15.14)<br>`ph_pos` 100% (mid 78% · second 5% · penult 5%) | idx = 말 첫 음에서 몇째 · ridx = 끝에서. 4음 넘는 말: first · second · mid · penult · last, 8음 넘는 말: 10분위, head(앞 2) · body · tail(끝 2). |
| **말 시작 뒤 박 · 초** `phrase_elapsed` | note · 상황 | `ph_elapsed_b`, `ph_elapsed_s`, `ph_quint` | `ph_elapsed_b` 100% (평균 7.10)<br>`ph_elapsed_s` 100% (평균 2.31)<br>`ph_quint` 97% (0 22% · 2 20% · 3 20%) | 말 첫 음에서 지난 박(t 차이) · 초 · 6음 넘는 말에서 음 차례의 5분위. |
| **앞 낱말 두 개 (앞에서 한 말)** `prev_words` | note · 상황 | `prev_tok1`, `prev_tok2`, `prev_land_rel` | `prev_tok1` 100% (S- 16% · S+ 16% · L- 9%)<br>`prev_tok2` 100% (S- 15% · S+ 15% · < 12%)<br>`prev_land_rel` 72% (1 26% · 5 25% · b7 17%) | 같은 말 안 앞 두 음의 뼈대 낱말(낱말 + 방향, 없으면 '<') · 앞 착지의 도수 · 앞 음 뒤의 쉼 표시. |
| **말 길이 (초 · 박 · 음 수)** `phrase_len` | phrase · 모양 | `start_i`, `end_i`, `n_notes`, `len_s`, `len_b`, `plen_class`, `short` | `start_i` 100% (평균 349.59)<br>`end_i` 100% (평균 366.53)<br>`n_notes` 100% (평균 17.94) | 음 수 · len_s (첫 음 시작 ~ 마지막 소리 끝) · len_b (박) · len_class = 솔로 안 3분위 S · M · L · short = 2초 아래. |
| **말 앞 쉼 (숨 길이) · 긴 숨** `rest_before` | phrase · 모양 | `gap_before_s`, `gap_before_b`, `onset_gap_before_b`, `gap_rel`, `long_breath_before` | `gap_before_s` 96% (평균 0.84)<br>`gap_before_b` 96% (평균 2.38)<br>`onset_gap_before_b` 96% (평균 3.14) | gap_s = 첫 음 - 앞 말 소리 끝 (음수면 0) · gap_b (박) · onset_gap_b = 첫 t - 앞 말 마지막 음 t (울림과 상관없어 앱과 견줄 때) · gap_rel = gap_s / 앞 쉼 8개까지의 가운데 (첫 쉼은 빠르기 띠의 실제 가운데) · long_breath = gap_rel ≥ 2. |
| **문단 (번호 · 길이 · 구실)** `paragraph` | phrase · 모양 | `para_id`, `para_len`, `para_role` | `para_id` 100% (평균 2.14)<br>`para_len` 100% (평균 16.90)<br>`para_role` 100% (mid 76% · last 11% · first 11%) | 문단 = 긴 숨 없이 이어진 말들 (솔로 첫 말이 문단 0을 연다). para_id · para_len(말 수) · para_role only · first · mid · last (뒤를 봐야 아는 결과라 '모양'. 고르기 전에 볼 수 있는 것은 para_pos). |
| **문단 안 자리 (지금까지)** `para_pos` | phrase · 상황 | `idx_in_para`, `para_elapsed_s` | `idx_in_para` 100% (평균 7.95)<br>`para_elapsed_s` 100% (평균 29.13) | 고르기 전에 볼 수 있는 것만: idx_in_para (문단에서 몇째 말) · para_elapsed_s (문단 시작부터 이 말 시작까지 초). |
| **앞 말 (길이) · 짧은 말 무리** `prev_phrase` | phrase · 상황 | `prev_len_b`, `prev_len_s`, `prev_short`, `short_run` | `prev_len_b` 96% (평균 9.13)<br>`prev_len_s` 96% (평균 3.16)<br>`prev_short` 96% (0 60% · 1 40%) | 고르기 전에 볼 수 있는 것: prev_len_b · prev_len_s = 앞 말 길이 · prev_short = 앞 말이 2초 아래 · short_run = 앞까지 이어진 짧은 말 수 (이 말은 빼고). |
| **말 뒤 쉼 · 길이 갈래 (결과)** `len_after` | phrase · 모양 | `next_gap_b`, `prev_class` | `next_gap_b` 96% (평균 2.38)<br>`prev_class` 100% (L 33% · M 32% · S 31%) | 뒤를 봐야 아는 것: next_gap_b = 이 말 뒤 쉼(박) · prev_class = 앞 말의 솔로 안 3분위 S · M · L. |
| **말 시작 자리** `phrase_start_slot` | phrase · 모양 | `start_pos`, `start_slot3`, `pickup`, `pickup_len`, `start_vs_change`, `start_phase4`, `start_phase8`, `start_form_bar` | `start_pos` 93% (1& 15% · 3 15% · 1 14%)<br>`start_slot3` 100% (on 35% · & 33% · other 32%)<br>`pickup` 100% (0 62% · 1 38%) | 첫 음의 박 자리(beat_pos) · on · & · other · 못갖춘(마디 뒤 절반에서 시작해 다음 마디로 넘어감) · 못갖춘 음 수 · 코드 바뀜과의 사이(on change · ≤1박 앞 · 1-2박 앞 · mid-chord) · 4 · 8마디 묶음 안 마디 · 구간 안 마디 (못갖춘은 들어가는 마디). |
| **말 끝 자리 · 끝 음** `phrase_end_slot` | phrase · 모양 | `end_pos`, `end_slot`, `end_dur_b`, `end_dur_s`, `end_rel`, `end_tc`, `end_job`, `end_vs_change`, `end_phase4`, `end_form_bar` | `end_pos` 93% (1 14% · 4& 14% · 2& 14%)<br>`end_slot` 100% (on 39% · & 33% · a 10%)<br>`end_dur_b` 100% (평균 0.80) | 끝 음의 박 자리 · 박 안 자리 · 길이(박 · 초) · 도수 · 코드톤 갈래 · 그 코드의 일 · 코드 바뀜과의 사이 (on change · ≤1박 앞 · 바뀐 뒤 1박 안 · mid-chord) · 4마디 묶음 안 마디 · 구간 안 마디. |
| **앞 말 받기 (전문가 표시)** `idea_backref` | phrase · 모양 | `idea_class`, `idea_main` | `idea_class` 50% (new 75% · rep# 11% · cont 4%)<br>`idea_main` 48% (lick 50% · line 32% · melody 7%) | 말 첫 음에서 시작하는 IDEA 단위로: new · rep# (바로 앞을 되풀이 · 바꿔) · seq+ · seq- (바로 앞을 위 · 아래로 옮김) · back#N (2개 넘게 앞) · glued ('~' = 같은 말로 이어 붙임, 변형 아님) · cont (말 경계가 단위 안) · void->new (일부러 쉰 뒤 새 생각). idea_main = 큰 갈래 (lick · line · melody · rhythm · expressive …). |
| **앞 말과 닮음 (앱과 같은 잣대)** `echo_sim` | phrase · 모양 | `start_run`, `iv5_sim`, `echo_shift` | `start_run` 96% (1 66% · 2 20% · 3 7%)<br>`iv5_sim` 92% (0.0 24% · 0.2 24% · 0.4 19%)<br>`echo_shift` 96% (평균 0.04) | 앞 말과: start_run = 첫 음부터 느슨하게 같은 모양이 이어진 음 수 · iv5_sim = 처음 5개 음정이 1반음 안으로 같은 몫 · echo_shift = 첫 음 높이 차이. |
| **숨 비율 · 쉼의 들쭉날쭉** `breath_ratio` | solo · 모양 | `breath_ratio`, `gap_cv`, `gap_p90_50`, `s2s_cv`, `s2s_even`, `landing_rate` | `breath_ratio` 100% (평균 0.18)<br>`gap_cv` 90% (평균 0.50)<br>`gap_p90_50` 90% (평균 1.97) | breath_ratio = 말 사이 쉼의 합 / (마지막 소리 끝 - 첫 음). 말 8개 넘는 솔로: gap_cv (쉼의 변동 계수) · gap_p90_50 · s2s_cv (말 시작 간격의 변동) · s2s_even (잇단 시작 간격이 ±10% 안인 몫). landing_rate = 말 안 박 가운데 박 머리 착지 박의 몫. |
| **전문가 생각 단위 (IDEA)** `idea_unit` | unit · 모양 | - | 15414개 · 615가지 | IDEA 단위마다: 값 그대로(key) · 큰 갈래 · 이어 붙임(~) · 앞 단위 거리 · 꾸밈(* 바꿈 · + 위로 · - 아래로 · = 그대로) · 일부러 쉰 뒤(void). |
| **뒤에 오는 말 (결과)** `next_words` | note · 모양 | `next_tok1`, `next_tok2`, `next_land_rel` | `next_tok1` 100% (S- 17% · S+ 16% · L- 10%)<br>`next_tok2` 100% (S- 16% · S+ 15% · > 12%)<br>`next_land_rel` 79% (1 28% · 5 25% · b7 15%) | 검수: '전 후 어떤 노랫말'의 뒤쪽. next_tok1 · next_tok2 = 같은 말 안 뒤 두 음의 뼈대 낱말 ('>' 없음) · next_land_rel = 다음 착지의 도수. |
| **말 안 작은 숨** `intra_rest` | phrase · 모양 | `intra_rests`, `intra_rest_b1`, `has_intra` | `intra_rests` 100% (0 96% · 1 3% · 2 1%)<br>`intra_rest_b1` 100% (0 94% · 1 5% · 2 1%)<br>`has_intra` 100% (0 96% · 1 4%) | 검수: 말 안의 쉼. intra_rests = 소리 쉼 ≥ max(0.5박, 0.3초)인 자리 수 · intra_rest_b1 = 다음 음까지 1박 넘게 빈 자리 수 · has_intra = 하나라도. |

## 모양 · 음역

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **앞 · 뒤 음과의 음정** `iv_prev` | note · 모양 | `iv_prev`, `iv_prev_b`, `iv_next` | `iv_prev` 94% (평균 -0.08)<br>`iv_prev_b` 94% (whole 29% · half 28% · third 27%)<br>`iv_next` 94% (평균 -0.08) | 같은 말 안 앞 음과의 음정(반음, 부호 있음)과 칸 repeat · half · whole · third · 4th-5th · 6th-oct · >oct. iv_next = 다음 음과의 음정. |
| **같은 방향 길이** `dir_run` | note · 모양 | `run_len`, `run_pos`, `step_run`, `chrom_run` | `run_len` 90% (1 24% · 2 20% · 3 17%)<br>`run_pos` 90% (1 47% · 2 23% · 3 13%)<br>`step_run` 53% (1 36% · 2 23% · 3 13%) | 말 안에서 같은 방향 걸음이 이어진 길이(같은 음은 건너뜀)와 지금 음이 그 안 몇째인가. step_run = 1 · 2반음 걸음만 · chrom_run = 반음만. |
| **내 음역 자리** `reg_zone` | note · 상황 | `reg_zone`, `reg_rel` | `reg_zone` 100% (mid 48% · high 18% · low 18%)<br>`reg_rel` 100% (평균 -0.25) | 솔로 자기 음 높이 분포에서: vlow <P10 · low P10-30 · mid P30-70 · high P70-90 · vhigh >P90. reg_rel = 솔로 가운데 음에서 반음. |
| **직전 걸음 (뜀 뒤 되돌기)** `prev_move` | note · 상황 | `prev_move`, `move_next` | `prev_move` 94% (step_down|below 16% · step_up|above 14% · step_down|above 13%)<br>`move_next` 84% (continue 55% · reverse 42% · repeat 3%) | 앞 걸음 갈래(step 1-2 · skip 3-4 · leap 5-7 · big ≥8, up · down) × 지금 음이 솔로 가운데보다 위 · 아래. move_next = 다음 걸음이 reverse · continue · repeat. |
| **말의 활 · 폭 · 새 말 첫 음 자리** `phrase_arc` | phrase · 모양 | `arc_drift`, `arc_peak_q`, `zone_start`, `zone_peak`, `zone_low`, `zone_end`, `range_st`, `start_jump`, `prev_end_zone` | `arc_drift` 87% (lower 46% · higher 31% · same 23%)<br>`arc_peak_q` 87% (0 40% · 1 18% · 4 17%)<br>`zone_start` 87% (mid 39% · high 20% · low 18%) | 5음 넘는 말: drift (끝 - 첫 음: lower < -2 · higher > +2 · same) · 첫 꼭대기 자리 5분위 · 첫 · 꼭대기 · 바닥 · 끝 음의 음역 자리. range_st = 폭(반음). start_jump = 앞 말 끝 음 → 이 말 첫 음 (반음) · prev_end_zone. |
| **한두 마디 안 음 폭 (손 박스)** `local_span` | beat · 모양 | `bar_range`, `bar2_range` | `bar_range` 88% (평균 8.07)<br>`bar2_range` 96% (평균 11.55) | 검수: 엔진은 손 박스(가운데에서 5 · 7반음) 안에 줄을 둔다. bar_range = 그 마디 음들의 폭 · bar2_range = 그 마디와 다음 마디를 합친 폭 (반음, 음이 둘 넘을 때). |
| **기타 줄 · 프렛 (손 이동이 가장 적은 길)** `fret_note` | note · 모양 | `g_string`, `g_fret`, `g_oct` | `g_string` 97% (5 47% · 4 32% · 3 14%)<br>`g_fret` 97% (3 17% · 1 12% · 4 11%)<br>`g_oct` 97% (0 96% · -12 4% · 12 1%) | 말(native)마다 옥타브를 기타 음역으로 맞춘 뒤(g_oct) 표준 조율에서 손 이동이 가장 적은 (줄, 프렛) 길. g_string 0 = 6번줄 … 5 = 1번줄 · g_fret. 기타 음역 밖이 남으면 NULL. |
| **기타 손자리에 드나 (자리 옮김 · 프렛 폭)** `fret_fit` | phrase · 모양 | `fret_shifts`, `fret_span`, `fret_box0` | `fret_shifts` 99% (평균 4.52)<br>`fret_span` 99% (3 15% · 5 15% · 4 10%)<br>`fret_box0` 99% (0 84% · 1 16%) | 말마다 위 길에서: fret_shifts = 자리를 옮긴 수 (4프렛 손 창 밖 음이 나올 때마다, 개방현 빼고) · fret_span = 개방현 뺀 프렛 폭 · fret_box0 = 한 자리(옮김 없이)로 치는 말인가. |

## 뼈대

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **코드 안 도수 · 코드톤 갈래** `chord_rel` | note · 모양 | `chord_rel`, `tone_class` | `chord_rel` 96% (1 14% · 5 14% · 9 10%)<br>`tone_class` 96% (CT 52% · T 21% · OUT 11%) | 박 줄 코드에서 음의 도수 (1 · b9 · 9 · #9/b3 · 3 · 11 · #11/b5 · 5 · b13/#5 · 13/6 · bb7 · b7 · 7). tone_class: CT 코드톤 · T 자연 텐션 · ALT 도미넌트의 b9 #9 #11 b13 · AV 지나가는 음계 음 · OUT 그 밖. |
| **뼈대 낱말 (음마다 하나)** `skel_word` | note · 모양 | `word`, `wdir`, `wsub`, `tok`, `chord_rel_push`, `rest_after`, `rest_ioi` | `word` 100% (S 34% · L 22% · C 13%)<br>`wdir` 100% (- 47% · + 43% · · 6%)<br>`wsub` 28% (on 60% · push 18% · start 15%) | 음마다 낱말 하나: L 착지(on 박 머리 · push 당겨 앉기) · S 스케일 걸음 · C 반음 · 밖 걸음 · A 코드톤 건너뛰기 · H 머묾 · 되풀이, 남는 것 T 텐션 건너뛰기 · O 밖 건너뛰기(sub alt), N 코드 없음. 방향 + 위로 · - 아래로 · 0 같은 음 · '·' 말 처음 (L은 + = 아래에서 올라와 앉음). tok = 낱말 + 방향. rest_after: '_' 말 안 0.5박 넘는 쉼 · '/' 말 끝(쉼 칸 short <0.5초 · normal · long 긴 숨). |
| **착지로 들어가는 길** `approach_type` | note · 모양 | `approach`, `approach_chg` | `approach` 22% (step_above 16% · step_below 14% · ct_skip_below 13%)<br>`approach_chg` 20% (0 74% · 1 26%) | 착지(L)마다 바로 앞 두 음으로: start (앞 음이 없거나 2박 넘게 앞) > repeat > enclosure (앞 두 음이 목표 위아래로 갈림, 1-2 · 1-3반음) > chrom_above · chrom_below (반음, 목표 코드 음계 밖) > step_above · step_below (≤2) > ct_skip_above · below (3-9반음, 목표 코드의 코드톤) > skip (3-4) > leap (≥5). chg = 앞 음과 코드 덩어리가 다름. |
| **착지 도수 · 바뀐 코드 첫 음** `land_degree` | note · 모양 | `land_rel`, `span_first`, `left_job` | `land_rel` 22% (1 28% · 5 26% · b7 15%)<br>`span_first` 100% (0 89% · 1 11%)<br>`left_job` 11% (ii→V 15% · V→I 11% · I arrival 11%) | land_rel = 착지의 도수 (당겨 앉기는 다음 박 코드에서). span_first = 새 코드 덩어리의 첫 박 안에 그 덩어리 첫 음으로 나온 음 · left_job = 떠나온 코드의 일. |
| **박마다 착지 · 첫 음 갈래** `landing_rate` | beat · 모양 | `land_beat` | `land_beat` 80% (landing 32% · offbeat first 30% · onbeat scale 15%) | 말 안 박마다 첫 음으로: landing (박 머리 착지) · onbeat scale (박 머리 음계 음, 코드톤 아님) · onbeat out · repeat · offbeat first (첫 음이 박 뒤) · no onset · no chord. |
| **착지 사이 길 · 앞뒤 조각** `landing_path` | unit · 모양 | - | 34137개 · 5471가지 | 착지 La 뒤부터 다음 착지 Lb까지(Lb 포함)의 낱말 차례, 같은 말 안 · 사이 음 6개까지 (넘으면 'long:N'). n_between · beats_between · iv_land (La → Lb 반음) · chg (코드 덩어리가 바뀜) · La · Lb 도수 · 리듬 무늬 (시작 자리 + 12분의 1박 간격) · 앞 길 · 다음 길 · 말 안 몇째 · 말의 마지막 길. |
| **코드 바뀜 건너기 (음정 · 가이드톤)** `change_crossing` | unit · 모양 | - | 18361개 · 2615가지 | 코드 덩어리가 바뀌는 자리마다 같은 말 안에서: 바뀌기 1박 안 앞의 마지막 음 + 바뀐 뒤 1박 안의 첫 음. 음정 갈래(same · step ≤2 · third ≤4 · leap) · 옛 코드 도수 → 새 코드 도수 · 가이드톤 움직임(3 · 7도 → 3 · 7도, 2반음 안). |
| **코드 하나 안에서 코드음 그리기** `span_outline` | span · 모양 | `span_notes`, `has1`, `has3`, `has5`, `has7`, `has37` | `span_notes` 100% (평균 6.67)<br>`has1` 92% (1 55% · 0 45%)<br>`has3` 92% (1 51% · 0 49%) | 검수: 코드 덩어리 안 음들이 그 코드의 근음 · 3도 · 5도 · 7도(6)를 소리 냈나. span_notes = 그 덩어리 안 음 수 · has1 · has3 · has5 · has7 · has37 (3 · 7도 둘 다). |

## 표현

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **말 안 세기 (dB)** `loud_rel_phrase` | note · 모양 | `lp`, `lp_class` | `lp` 99% (평균 -0.48)<br>`lp_class` 99% (normal 63% · accent 16% · soft 12%) | lp = loud_med - 같은 말의 가운데 (쓸 만한 값: NULL 아님 · 0 넘음 · 솔로 가운데에서 30 dB 안, 말에 셋 넘게). 칸 accent ≥+3 · normal · soft -3 ~ -6 · ghost ≤-6. |
| **끊음 비율 (길이 / 간격)** `artic_ratio` | note · 모양 | `art`, `art_class` | `art` 94% (평균 0.83)<br>`art_class` 94% (legato 54% · detached 42% · staccato 4%) | art = 길이 / 다음 음까지 간격 (같은 말 안). legato ≥0.85 · detached 0.5-0.85 · staccato <0.5. |

## 메타

| 지표 | 단계 · 종류 | 열 | 채워짐 · 흔한 값 | 정의 |
|---|---|---|---|---|
| **연주자 · 곡 · 솔로** `performer_tune` | solo · 메타 | `performer`, `compid`, `title`, `instrument`, `era`, `inst_family`, `rec_decade`, `tune_source` | `performer` 100% (평균 0.00)<br>`compid` 100% (평균 145.43)<br>`title` 100% (평균 1.13) | 연주자 · 곡(compid) · 제목 · 악기 · 시대(style → early · bebop · mainstream · modern · free) · 악기 갈래 · 녹음 10년 · 곡 출처(ORIGINAL · 스탠더드). 연주자는 '몇 명이 쓰나'를 세는 데만. |

