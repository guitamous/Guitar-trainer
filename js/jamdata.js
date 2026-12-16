/*
 * jamdata.js — 잼 파트너의 리듬: 실제 재즈 솔로에서 센 숫자 (tools/wjazzd-jam.js가 만든다. 손으로 고치지 않는다)
 *  자료: Weimar Jazz Database (WJazzD), Jazzomat Research Project, HfM Franz Liszt Weimar. ODbL 1.0
 *  Contains information from the Weimar Jazz Database, which is made available under the Open Database License (ODbL).
 *  - swing: 4/4 스윙 솔로에서 센 것
 *  - first · mid · last · single: 프레이즈의 첫 마디 · 가운데 마디 · 끝 마디 · 한 마디짜리 프레이즈의 리듬 → 나온 횟수.
 *    리듬은 8분음표 여덟 칸(1 & 2 & 3 & 4 &)이고 x가 음이 시작하는 칸. 여러 솔로에서 되풀이해 나온 것만 넣었다
 *  - next: 앞 마디 리듬 → 그다음에 온 마디 리듬(가운데 · 끝)의 횟수
 *  - swingAll (공부 17차, 연주자 모드): 같은 표를 모든 마디로 (셋잇단 · 16분이 든 박은 8분 칸으로 접어서. swing은 8분 칸뿐인 마디 58%만 센 것)
 *  - hold: 다음 음까지 g칸 남았을 때 몇 칸을 끌었나 (hold[g][끈 칸 − 1]) · final: 끝 음을 끈 칸 수(1~16) · touched: 프레이즈가 걸친 마디 수(1~8)
 *  - ref: 견줄 숫자 (스윙 솔로의 모든 프레이즈). 머신이 지은 줄을 이것과 견줘 본다
 *  방법과 한계: docs/jazz-stats.md '잼 파트너의 리듬'
 */
(function (root) {
  'use strict';
  const TT = (root.TT = root.TT || {});
  TT.jamData = Object.freeze({
  "source": "Weimar Jazz Database (WJazzD) · Jazzomat Research Project, HfM Franz Liszt Weimar · ODbL 1.0",
  "swing": {
   "solos": 347, "phrases": 8541, "bars": 28089, "pureBars": 16215,
   "first": {".......x":762,"....xxxx":350,"......xx":296,".....xxx":274,"...xxxxx":153,".xxxxxxx":148,"..xxxxxx":146,".....x.x":103,"xxxxxxxx":93,"......x.":85,"....xx.x":77,"...x.xxx":62,".....xx.":58,"....x.xx":54,".x......":50,"....xxx.":49,".....x..":42,"...xxx.x":41,"....x..x":40,"xx......":38,"....x...":36,"....x.x.":35,"...x.x.x":34,"....xx..":33,"...xx.xx":28,"...xx..x":25,".x.xxxxx":25,"...x....":24,"...x..xx":23,".x.x.x.x":23,"...x...x":21,"...xx...":21,".xxx.xxx":21,"x.xxxxxx":21,"..xxxx.x":20,".xxxxxx.":20,"...x..x.":19,"...xxxx.":18,"...xx.x.":17,"...xxx..":15,"..x.x...":15,"..xx.xxx":15,".xxxx.x.":15,".xxxx.xx":15,"...x.x..":14,".x..xxxx":14,".xxxxx.x":14,"..x.....":13,"..xx....":13,"...x.xx.":12,"..x.xxxx":12,"..xx..xx":12,"..xxx..x":12,"..xxxxx.":12,".xx.xxxx":12,"..xxx.xx":11,".xxxx..x":11,"x.......":11,"..x.x..x":10,".xxxxx..":10,"xxxxx.xx":10,"..x.x.x.":9,"..xx.x.x":9,"xxxxxx.x":9,".x..x...":8,".x..x.x.":8,"..x.x.xx":7,"..xxxx..":7,".x.xx.x.":7,".xx.....":7,".xx.x..x":7,"x.x.x..x":7,"xxxx.xxx":7,"xxxxxxx.":7,"..xxx.x.":6,".x.xxx.x":6,".xx....x":6,"x.x.x...":6,"x.x.x.x.":6,"x.x.x.xx":6,"x.x.xxxx":6,"xxxxx...":6,"xxxxx.x.":6,"..x...xx":5,"..xx..x.":5,".x..xx..":5,".xxx....":5,".xxx.x.x":5,".xxx.xx.":5,".xxxx...":5,"x...x...":5,"x...xxxx":5,"x.xxxx.x":5,"xx.x.x.x":5,"xxx.xxxx":5,"xxxxx..x":5,"..x.xx.x":4,".x....xx":4,".x..xxx.":4,".x.x....":4,".x.x..xx":4,".x.xx.xx":4,".x.xxxx.":4,".xx.x.x.":4,".xxx...x":4,"x...x..x":4,"x..xxxxx":4,"x.x.xx.x":4,"x.xx.x.x":4,"x.xx.xx.":4,"x.xx.xxx":4,"x.xxx.x.":4,"x.xxxxx.":4,"xx.....x":4,"xx..x...":4,"xx..xx.x":4,"xx.xxxxx":4,"xxx.xx.x":4},
   "mid": {"xxxxxxxx":1641,"xxxxxxx.":189,".xxxxxxx":172,"x.xxxxxx":156,"........":136,"xxxxxx.x":134,"xxxxx.xx":128,"xx......":117,"xxx.xxxx":115,"xx.xxxxx":110,"xxxx.xxx":108,"x.x.x.x.":92,"..xxxxxx":82,"x.......":67,"x.xxx.xx":59,"...xxxxx":58,"x..xxxxx":58,"xxxxx.x.":56,".x.x.x.x":55,".x......":54,"x.x.x.xx":54,"....xxxx":50,".xxx.xxx":50,"x.x.xxxx":46,"xxxxxx..":45,".x.xxxxx":43,"x..xx..x":40,"xxxxx..x":38,"xx.x.x.x":37,"xx.xxx.x":37,"x..x..x.":36,"x.xx.xxx":35,"x.xxxxx.":33,"xx..xxxx":33,"x...xxxx":32,"x.x.xx.x":32,"xxx.xxx.":32,"xxxx.x.x":31,"xxxxx...":31,".......x":30,"x..x.x.x":30,"x...x...":29,"x.x.x..x":29,"x...x..x":28,"xxx.x.xx":28,".xxxx.xx":26,"x.xx.xx.":26,"xx.xx.xx":26,"xxxx...x":26,"..x.x.x.":25,".x..x.x.":25,".x.x.xxx":25,"x..xx.xx":25,"xxx.x.x.":25,"xxxx.xx.":25,".xxxxx.x":23,".xxxxxx.":23,"x.....xx":23,"xx.....x":23,"....x.x.":22,"..x.xxxx":22,".x..x..x":22,"x.xxxx.x":22,".x..xxxx":21,"x..x.xxx":21,"xx..xx..":21,".x.xx.xx":20,".x.xxxx.":20,".xx.xxxx":20,"x..x....":20,"x.xx....":20,"xx.x.xxx":20,"xxxx..xx":20,"......xx":19,".....xxx":19,"....x..x":19,".x.xx.x.":19,".x.xxx.x":19,"x...x.x.":19,"x..x...x":19,"x.xx..xx":19,"xx..x.x.":19,".xx.x.x.":18,"xxx.xx.x":18,"...xx.xx":17,".x.x..x.":17,"x...xx.x":17,"x..xxxx.":17,"x.x.xxx.":17,"xx.xxx..":17,"...xxx.x":16,"..x.x..x":16,"..xx.xxx":16,"xx.xx.x.":16,"..x.x.xx":15,".x.x.x..":15,"x.x.x...":15,"x.xx.x.x":15,"xxx..xxx":15,"xxxx.x..":15,"......x.":14,"..xxx.xx":14,".x..x.xx":14,"x..xxx.x":14,"xxx.x..x":14,"....xx.x":13,"...x...x":13,"..x.x...":13,"..xx..xx":13,"..xxxxx.":13,".x..xx.x":13,".xx.x.xx":13,"x....xxx":13,"x...xxx.":13,"x.xxxx..":13,"xx.x....":13,"xx.x..xx":13,"xxx.x...":13,"...xx..x":12,"..xxxx..":12,".x.x....":12,".xxx....":12,"x......x":12,"x.xx...x":12,"x.xx..x.":12,"xx.x...x":12,"xx.xxxx.":12,"...x..x.":11,"...x.x.x":11,"...xx.x.":11,"..xx.x.x":11,"..xxxx.x":11,".x.x..xx":11,".xx.xx.x":11,".xxxx.x.":11,"x..xxx..":11,"x.xxx...":11,"x.xxx..x":11,"x.xxx.x.":11,"xx...xxx":11,"xx..x...":11,"xx..x.xx":11,"xx..xx.x":11,"xx.xx..x":11,"xxx.....":11,"xxxx....":11,"....x.xx":10,"....xx..":10,"....xxx.":10,"...x....":10,"...x.x..":10,"...xxx..":10,"..x.xx..":10,".x.x.xx.":10,".xx.xxx.":10,"x...xx..":10,"x..x..xx":10,"x.x...x.":10,"x.xx.x..":10,"xxx....x":10,"xxx...xx":10,"..x...x.":9,"..x.xx.x":9,"..xxx.x.":9,".x..x...":9,".x.xx..x":9,"x..x.x..":9,"xx....x.":9,"xx..x..x":9,"....x...":8,"...x.xx.":8,"...x.xxx":8,"...xxxx.":8,"..xx....":8,"..xxx...":8,"..xxx..x":8,".x...x.x":8,".x..xx..":8,".x.x...x":8,".xx.x...":8,".xxx...x":8,".xxx.xx.":8,".xxxx..x":8,"x....x.x":8,"x...x.xx":8,"x..x.xx.":8,"x..xx.x.":8,"x.x.....":8,"x.x...xx":8,"x.x..x.x":8,"xx....xx":8,"xx..xxx.":8,"xx.x..x.":8,"xx.xx...":8,"xxx.xx..":8,"..x...xx":7,"..x..x.x":7,"..x.xxx.":7,"..xx...x":7,".x..xxx.":7,".xx..x.x":7,".xxx..xx":7,".xxx.x.x":7,"x..xx...":7,"xx...x.x":7,"xx.x.x..":7,"xx.x.xx.":7,"xxxx..x.":7,".....x.x":6,".x.....x":6,".x....xx":6,".x...xxx":6,".xx..xxx":6,".xxxxx..":6,"x.....x.":6,"x.x....x":6,"x.x.xx..":6,"xxx..x.x":6,"..x.....":5,"..xx..x.":5,"..xx.xx.":5,".x....x.":5,".xx.....":5,".xx..xx.":5,".xx.xx..":5,".xxx.x..":5,".xxxx...":5,"x.x..xxx":5,".....x..":4,"...x..xx":4,"...xx...":4,".x...x..":4,".x...xx.":4,".xx....x":4,".xx.x..x":4,"x....xx.":4,"x.x..x..":4,"x.x..xx.":4,"xx...xx.":4},
   "last": {"x.......":1095,"xx......":584,".x......":248,"xxxx....":212,"xxxxx...":143,"xxx.....":138,"xxxxxx..":134,"x.x.....":121,"x..x....":102,"x.xx....":98,".xx.....":78,"xx.x....":67,"xxxxxxxx":61,".xxx....":56,"..x.....":53,"xxxxxxx.":53,"x.x.x...":47,"xx..x...":46,"xxx.x...":45,"..xx....":38,"x..xxx..":36,"x.xxx...":36,".x.x....":35,"...x....":34,"x...x...":32,".xxxx...":30,"...xxx..":29,"xx.xx...":26,"xxxx.x..":26,".x..x...":25,"xxxxx.xx":25,"..x.x...":24,".xxxxx..":24,"....xx..":22,"..xxx...":20,".xx.x...":20,"xx.xxx..":20,"....x...":19,"x.x.xx..":19,"xx..xx..":19,"xxxxxx.x":19,"..xxxx..":18,"x.x.x.x.":17,"...xx...":16,"xx.x.x..":16,"xxx.xx..":16,"xxxxx.x.":16,"x...xx..":14,"x.xxxx..":14,".x.x.x..":13,".x.xx...":13,"x..x.x..":13,"x..xx...":13,"x.xx.x..":13,"xxxx.xx.":13,".x.xxx..":11,"x.x.x.xx":11,"xxx.x.x.":11,"xxx.xxx.":11,"..x.xx..":10,"x.xxx.x.":10,"xx..x.x.":10,"xx.xxxxx":10,".xxxxxx.":9,"x..xxxxx":9,"x.xx.xx.":9,"x.xxx.xx":9,"xxxx..x.":9,"...xx.x.":8,"..xx.x..":8,"..xxxxx.":8,".xxx.x..":8,"x...x..x":8,"x...x.xx":8,"x.x.xx.x":8,"...x.x..":7,"..x.x.x.":7,".xx.xx..":7,"x.x.xxxx":7,"xxxx.xxx":7,"....xx.x":6,".x..x.x.":6,".xxxxxxx":6,"x.x.xxx.":6,"x.xx..xx":6,"x.xxxxx.":6,"xx.x.xx.":6,"xxx.x.xx":6,"xxx.xx.x":6,"xxx.xxxx":6,"...x.xx.":5,"..x.x.xx":5,"..xx..xx":5,"..xxxxxx":5,".x.xx.x.":5,".xx.x.xx":5,".xxx.xx.":5,".xxx.xxx":5,".xxxx.x.":5,"x...xxx.":5,"x..x.xx.":5,"x..x.xxx":5,"x..xxxx.":5,"xx..x.xx":5,"xx.xx.x.":5,"xx.xxx.x":5,"xxxx..xx":5,"....xxx.":4,"...x...x":4,"...xxxxx":4,"..x.xx.x":4,".x....xx":4,".x.xx.xx":4,".x.xxxxx":4,".xx.xxx.":4,"x...xxxx":4,"x..x..x.":4,"x..xx.x.":4,"x.x.x..x":4,"x.xxxx.x":4,"xx.x.x.x":4,"xx.xx.xx":4,"xxx..x..":4,"xxx..xx.":4},
   "single": {"...xxx..":18,"....xx..":17,".....xxx":15,"..xx....":15,"....xxxx":13,"....x...":11,".xxx....":11,"xxxxx...":11,"......xx":10,"....xxx.":10,".....x.x":9,"..xxx...":9,"..xxxx..":9,"xxxx....":9,".....xx.":8,"...x....":7,"...x.x..":7,"...xx...":7,"...xxxxx":7,"x.......":7,"xxx.....":7,"....xx.x":6,"...xxxx.":6,"..x.x...":6,".xx.....":6,".xxxx...":6,"xx......":6,"....x.x.":5,"..x.....":5,".xxxxx..":5,"x.xx....":5,"x.xxx...":5,"xxxx.xx.":5,"....x.xx":4,"...xxx.x":4,"..xx.x..":4,"..xxxxx.":4,".x......":4,".x.xx...":4,".xxxxxx.":4},
   "next": {
    "........": {"mid":{"........":37},"last":{"x.......":8,"..x.x...":3,"xx......":3}},
    ".......x": {"last":{"x.......":17,"xx......":16,"xxxx....":10,".x......":9,"xxx.....":7,"xxxxxx..":5,".xx.....":4,"xxxxx...":4,"..xxx...":3,".xxx....":3,"xxxxxxxx":3},"mid":{"xxxxxxxx":61,".xxxxxxx":16,"x.xxxxxx":11,"xxxxx.xx":10,"xx.xxxxx":9,"xxxxxxx.":8,".x.x.x.x":7,"x..xxxxx":5,"x.xxx.xx":5,"xxxx.xxx":5,"xxxxxx.x":5,"...xxxxx":4,"..xxxxxx":4,".x..xxxx":4,".x.xxx.x":4,"x......x":4,"xx.....x":4,"xx.x.xxx":4,"xxx.xxxx":4,".x.x....":3,".x.xx.x.":3,".x.xx.xx":3,".x.xxxxx":3,".xx..x.x":3,"x.......":3,"x.x.x...":3,"x.x.x.xx":3,"xx.x.x.x":3,"xxxxx.x.":3}},
    "......x.": {"last":{"x.......":12,"xx......":3}},
    "......xx": {"mid":{"xxxxxxxx":34,"x.xxx.xx":6,"x.xxxxxx":4,"xxx.xxxx":4,"..xx..xx":3,"xxxxx.xx":3,"xxxxxxx.":3},"last":{"x.......":19,".x......":9,"xx......":6,"xxxx....":5}},
    ".....x..": {"mid":{"x.x.x.x.":3},"last":{"x.......":4}},
    ".....x.x": {"last":{".x......":3,"x.......":3},"mid":{"xxxxxxxx":4,"x.xxx.xx":3}},
    ".....xx.": {"last":{"x.......":5,"xx......":4}},
    ".....xxx": {"last":{"x.......":9,"xx......":5,".x......":4,".xxx....":3,"xxxx....":3},"mid":{"xxxxxxxx":39,".xxx.xxx":6,"xxxxxxx.":6,"xxxxx.xx":5,"xxxx.xxx":4,"x.x.x.x.":3}},
    "....x...": {"mid":{"........":3}},
    "....x.x.": {"mid":{"xxxxxxxx":3}},
    "....x.xx": {"last":{"xx......":3},"mid":{"xxxxxxxx":5}},
    "....xx..": {"last":{"x.......":4}},
    "....xx.x": {"last":{"xx......":6,"....xx..":3},"mid":{"xxxxxxxx":4,".x......":3}},
    "....xxxx": {"last":{"x.......":10,"xx......":10,"xxxxx...":7,"xxxxxx..":6,".xx.....":3,"xx.x....":3,"xxxx....":3,"xxxx.x..":3},"mid":{"xxxxxxxx":83,"xxxxxx.x":7,".xxxxxxx":5,"x..xxxxx":5,"xxxxxxx.":5,"xxxxx.xx":4,".xxx.xxx":3,"xx.xxxxx":3,"xxxx.xxx":3}},
    "...x...x": {"mid":{"xxxxxxxx":3},"last":{"..x.....":3}},
    "...x..x.": {"mid":{".x..x..x":3}},
    "...x..xx": {"mid":{"xxxxxxxx":3}},
    "...x.xxx": {"mid":{"xxxxxxxx":11,"xxxxxxx.":3}},
    "...xx..x": {"mid":{"xxxxxxxx":3}},
    "...xx.x.": {"last":{"x.......":3}},
    "...xx.xx": {"last":{"x.......":6,"xx......":4}},
    "...xxx.x": {"last":{"x.......":5,".x......":3},"mid":{"xxxxxxxx":3}},
    "...xxxx.": {"last":{"x.......":3}},
    "...xxxxx": {"mid":{"xxxxxxxx":31,".xxxxxxx":6,"xxxxxxx.":4,"xxxxxx..":3,"xxxxxx.x":3},"last":{"x.......":7,"xx......":7,"xxxxx...":5,"xxxx....":4,"xxxxxx..":4,".x......":3}},
    "..x.x...": {"mid":{"x.x...x.":3}},
    "..x.x..x": {"last":{"xx......":3}},
    "..x.x.x.": {"last":{"x.......":4},"mid":{"x...x.x.":3}},
    "..xx.xxx": {"last":{".x......":4},"mid":{"xxxxxxxx":4}},
    "..xxx.x.": {"last":{"x.......":3}},
    "..xxxx.x": {"last":{".x......":4}},
    "..xxxxx.": {"mid":{"xxxxxxxx":4}},
    "..xxxxxx": {"mid":{"xxxxxxxx":55,"x...xxxx":4,"xxxxxx.x":4,"xxxxxxx.":3},"last":{"x.......":8,"xxxxx...":6,".x......":4,"xx......":3,"xxx.....":3,"xxxxxxxx":3}},
    ".x......": {"mid":{"........":6}},
    ".x..x.x.": {"mid":{"x..x..x.":3}},
    ".x..xxxx": {"mid":{"xxxxxxxx":4}},
    ".x.x..xx": {"last":{"x.......":3}},
    ".x.x.x..": {"last":{"x.......":3}},
    ".x.x.x.x": {"last":{".x......":5,"x.......":3,"x.xx....":3},"mid":{".x.x.x.x":5}},
    ".x.x.xx.": {"last":{"x.......":3}},
    ".x.x.xxx": {"mid":{"xxxxxxxx":3}},
    ".x.xxxxx": {"last":{"x.......":4,"xxxxx...":3},"mid":{"xxxxxxxx":7}},
    ".xx.xxxx": {"last":{"x..x....":3,"xx......":3},"mid":{"xxxxxxxx":4}},
    ".xxx.xxx": {"last":{"x.......":4},"mid":{"xxxxxxxx":5,"xxxxxxx.":3}},
    ".xxxx.x.": {"last":{"x.......":3}},
    ".xxxx.xx": {"mid":{"xxxxxxxx":5},"last":{"x.......":3}},
    ".xxxxxx.": {"last":{"x.......":4}},
    ".xxxxxxx": {"mid":{"xxxxxxxx":59,"xxxxxxx.":7,"xxx.xxxx":5,"x.xxxxxx":4,"xx.xxxxx":4,"xxxx.xxx":4,"xxxxxx.x":4,"x..x..x.":3,"x..xxxxx":3},"last":{"x.......":15,"xx......":6,"x.x.....":4,"xxx.x...":4,"xxxxx...":4,"xxx.....":3,"xxxx....":3,"xxxxxxx.":3}},
    "x.......": {"mid":{"........":9},"last":{"x.......":4}},
    "x.....xx": {"last":{".x......":3}},
    "x....xxx": {"mid":{"xxxxxxxx":3}},
    "x...x.x.": {"mid":{"..x.x...":4}},
    "x...x.xx": {"last":{".x......":3}},
    "x...xxxx": {"last":{"x.......":3},"mid":{"xxxxxxxx":5}},
    "x..x....": {"mid":{"x..x....":3}},
    "x..x..x.": {"mid":{"x..x..x.":5,".x..x..x":3}},
    "x..xx..x": {"mid":{"x..xx..x":6,"xxxxxxxx":3},"last":{"xx......":5}},
    "x..xxx.x": {"last":{".x......":3}},
    "x..xxxx.": {"last":{"x..x....":3}},
    "x..xxxxx": {"mid":{"xxxxxxxx":14},"last":{"x.......":4}},
    "x.x.x..x": {"mid":{"x..xx..x":3}},
    "x.x.x.x.": {"last":{"x.......":10,"x.x.x.xx":3,"xx......":3},"mid":{"x.x.x.x.":8,"x.x.x.xx":5}},
    "x.x.x.xx": {"last":{".x......":3}},
    "x.x.xxxx": {"mid":{"xxxxxxxx":4},"last":{"xx......":6}},
    "x.xx..x.": {"last":{"x.......":3,"xx......":3}},
    "x.xx.xx.": {"last":{"x.......":3}},
    "x.xx.xxx": {"mid":{"xxxxxxxx":4}},
    "x.xxx.xx": {"mid":{"x.xxx.xx":9,"xxxxxxxx":6,"x.xxxxxx":4},"last":{"x.......":5}},
    "x.xxxx..": {"last":{"x.......":3}},
    "x.xxxxx.": {"mid":{"xxxxxxxx":4},"last":{"x.......":4}},
    "x.xxxxxx": {"last":{"x.......":9,"xxxx....":7,"x.x.....":4,"xxxxxxxx":4,"x..x....":3},"mid":{"xxxxxxxx":30,"x.xxxxxx":7,"xxxxxxx.":4}},
    "xx......": {"mid":{"........":6},"last":{"x.......":8}},
    "xx.x.x.x": {"mid":{".x.x.x.x":3},"last":{".x......":3}},
    "xx.xx.xx": {"last":{".x......":3},"mid":{"xxxxxxxx":4}},
    "xx.xxx.x": {"mid":{"xx.xxx.x":5}},
    "xx.xxxxx": {"last":{"x.......":6,"xxxx....":5,".xxxx...":3,"x.x.....":3,"xx......":3},"mid":{"xxxxxxxx":13,"xxx.xxxx":3,"xxxxxxx.":3}},
    "xxx.x...": {"last":{"xx......":3}},
    "xxx.x.xx": {"mid":{"xxxxxxxx":5}},
    "xxx.xxx.": {"mid":{"xxx.xxx.":3}},
    "xxx.xxxx": {"last":{"xx......":4},"mid":{"xxxxxxxx":17,"xxxxxxx.":3}},
    "xxxx..xx": {"mid":{"xxxxxxxx":4}},
    "xxxx.xx.": {"last":{"xx......":3}},
    "xxxx.xxx": {"last":{"x.......":9,"xxxx....":4,"xxx.....":3,"xxxxx...":3},"mid":{"xxxxxxxx":16,"xxxx.xxx":4}},
    "xxxxx...": {"mid":{"xxxxxxxx":4}},
    "xxxxx..x": {"mid":{"xxxxxxxx":4,".xxxxxxx":3}},
    "xxxxx.x.": {"last":{"x.......":5,"x..x....":4,"xx......":4},"mid":{"xxxxxxxx":4,"x...x...":3}},
    "xxxxx.xx": {"last":{"x.......":7,"xx......":7},"mid":{"xxxxxxxx":14,"xxx.xxxx":3,"xxxx.xxx":3}},
    "xxxxxx..": {"last":{"x.......":10}},
    "xxxxxx.x": {"last":{"x.......":6,"xx......":6,"xxxxx...":5,".x......":3},"mid":{"xxxxxxxx":9,"xxxxxx.x":4,".x.xxxxx":3,"xxxxxxx.":3}},
    "xxxxxxx.": {"last":{"x.......":13,"xx......":5,".x......":4,"xxxxxx..":4,"x..x....":3,"xxxx....":3,"xxxxx...":3},"mid":{"xxxxxxxx":16,"x.xxxxxx":5,"xxxxxxx.":4}},
    "xxxxxxxx": {"last":{"x.......":88,"xx......":56,"xxxx....":34,"xxxxxx..":32,"xxxxx...":27,"xxx.....":20,"xxxxxxxx":15,"xxxxxxx.":14,"x.xx....":10,".x......":9,"xxx.x...":7,"x.x.....":6,"x..x....":5,"xx.x....":5,"xxxx.xx.":5,"x..xxx..":4,"x.x.x...":4,"x.x.x.x.":4,"xxxx.x..":4,"xxxxx.xx":4,".xx.....":3,"x..xx...":3,"x.xxx...":3,"xxx.xx..":3},"mid":{"xxxxxxxx":442,"xxxxxxx.":38,"x.xxxxxx":27,"xxxxxx.x":25,"xxx.xxxx":24,"xxxxx.xx":24,".xxxxxxx":18,"xxxx.xxx":15,"xx.xxxxx":13,"xxxxx.x.":9,"xxxxxx..":9,"xxxxx...":7,"xxxxx..x":7,"x.xxx.xx":5,"xxx.xxx.":5,"x.x.x.x.":4,"x.x.x.xx":4,"x.x.xxxx":4,"xx..xxxx":4,"xx.xx.xx":4,"xxx.x.xx":4,".xxx.xxx":3,".xxxx.xx":3,"x...x...":3,"x...xxxx":3,"x..xx..x":3,"x..xxxxx":3,"xx..x.x.":3,"xx..xx..":3,"xxx.....":3,"xxx.x...":3,"xxx.x..x":3,"xxx.xx.x":3,"xxxx.xx.":3}}
   },
   "hold": {"2":[8075,3526],"3":[883,809,1229],"4":[255,106,302,456],"5":[77,24,50,110,168],"6":[23,12,7,7,54,84],"7":[104,7,3,3,8,30,47],"8":[26,13,9,5,8,12,32,155]},
   "final": [3979,1476,697,320,102,57,20,18,10,7,6,7,6,3,0,6],
   "touched": [437,986,462,269,130,68,30,50]
  },
  "swingAll": {
   "solos": 347, "phrases": 8541, "bars": 28089, "pureBars": 16215,
   "first": {"....xxxx":872,"......xx":785,".......x":765,"..xxxxxx":612,".....xxx":479,"xxxxxxxx":414,".xxxxxxx":361,"...xxxxx":314,"....xx.x":136,".....x.x":103,"......x.":85,"xx......":83,"...x.xxx":80,"....x.xx":73,"....xxx.":69,"...xxx.x":65,"....xx..":61,"..xxxx.x":61,".....xx.":58,".x......":51,"..xx.xxx":50,".x.xxxxx":47,"xxxxxx.x":43,".....x..":42,"...xx.xx":42,"....x..x":40,".xxx.xxx":37,"....x...":36,"....x.x.":35,".xxxxx.x":35,"...x.x.x":34,"..xx..xx":34,"..xxx.xx":34,".xxxxxx.":34,"...x..xx":33,"x.xxxxxx":33,"xxxxx.xx":33,"..xxxxx.":30,".xxxx.xx":28,"xxxx.xxx":28,"...xxxx.":27,"xx.xxxxx":27,"...xx..x":25,"..x.xxxx":25,"..xx....":25,".xxxxx..":25,"...x....":24,".x.x.x.x":23,".xx.xxxx":23,"...x...x":21,"...xx...":21,"...xxx..":21,"..xxxx..":20,".xxxx.x.":20,"xxxxxxx.":20,"...x..x.":19,"..xxx..x":19,".x..xxxx":18,"...xx.x.":17,"..xx...x":17,".xxxx..x":17,"..x.x...":15,"...x.x..":14,"xxx.xxxx":14,"..x.....":13,"..xx.x.x":13,"xx.xxx.x":13,"...x.xx.":12,".x.xxx.x":12,"xxxxx.x.":12,"xxxxxx..":12,"x.......":11,"..x.x..x":10,".xxx..xx":10,"xx....xx":10,"..x.x.x.":9,"..xxx.x.":9,"x.xxxx.x":9,"xx..xx.x":9,"xx..xxxx":9,"xxx.xx.x":9,"xxx.xxx.":9,"xxxx..xx":9,"xxxxx...":9,"..x.x.xx":8,".x..x...":8,".x..x.x.":8,".xxxx...":8,"x...xxxx":8,"x.x.xxxx":8,"..xx.x..":7,"..xx.xx.":7,"..xxx...":7,".x.xx.x.":7,".xx.....":7,".xx...xx":7,".xx.x..x":7,".xxx....":7,".xxx.xx.":7,"x.x.x..x":7,"x.xx.xxx":7,"x.xxxxx.":7,"xx.x.x.x":7,"xxxx.x.x":7,"..xx..x.":6,".x..xx..":6,".x..xx.x":6,".x.x.xxx":6,".x.xx.xx":6,".x.xxxx.":6,".xx....x":6,".xx.x.xx":6,"x..xxxxx":6,"x.x.x...":6,"x.x.x.x.":6,"x.x.x.xx":6,"xx.....x":6,"xx..x...":6,"xxxx...x":6,"xxxxx..x":6,"..x...xx":5,"..x.xx.x":5,".xxx.x.x":5,"x...x...":5,"x.x.xx.x":5,"xx..xx..":5,"xx.x...x":5,"xxxx....":5,"..x.xxx.":4,".x....xx":4,".x..xxx.":4,".x.x....":4,".x.x..xx":4,".xx.x.x.":4,".xx.xx.x":4,".xx.xxx.":4,".xxx...x":4,".xxx..x.":4,"x...x..x":4,"x.xx.x.x":4,"x.xx.xx.":4,"x.xxx.x.":4,"x.xxx.xx":4,"xx.x....":4,"xx.x.xx.":4,"xx.xx.xx":4,"xxx.x.x.":4,"xxxx.xx.":4},
   "mid": {"xxxxxxxx":3743,"xxxxxx.x":345,".xxxxxxx":339,"xx......":327,"xxxx.xxx":326,"xx.xxxxx":316,"x.xxxxxx":311,"xxxxxxx.":294,"xxxxx.xx":277,"xxx.xxxx":238,"..xxxxxx":162,"xxxxxx..":105,"x.xxx.xx":98,".xxx.xxx":95,"x.x.x.x.":92,"xx.xxx.x":90,"...xxxxx":89,"x..xxxxx":87,".x.xxxxx":78,"....xxxx":77,"xx..xxxx":77,"xxxxx.x.":73,"x.......":67,"xxxx..xx":64,"x.x.xxxx":63,"x.x.x.xx":61,"x.xxxxx.":61,"xxx.xxx.":61,"x.xx.xxx":59,"xxxxx..x":57,".x.x.x.x":55,".x......":54,".xxxxx.x":54,"x...xxxx":53,"xx.xx.xx":50,"xxxx.x.x":50,"xxx.x.xx":49,"xxxx...x":48,"x.xxxx.x":46,"xx.x.x.x":44,".xx.xxxx":43,"xxxx.xx.":43,"xxxxx...":41,"x..xx..x":40,"x.x.xx.x":40,".x.x.xxx":39,".xxxxxx.":39,"......xx":36,".xxxx.xx":36,"x..x..x.":36,"xxx.xx.x":36,"xx....xx":35,"xx..xx..":34,"xxx.x.x.":34,"..xxx.xx":33,"xx.x.xxx":33,"x.xx..xx":31,".......x":30,"..xx.xxx":30,"x..x.x.x":30,"x..xx.xx":30,"xx.xxxx.":30,".x.xxx.x":29,"x.....xx":29,"x...x...":29,"x.x.x..x":29,"..x.xxxx":28,"x...x..x":28,"x.xx.xx.":28,"xx.xxx..":28,"xxxx....":28,".x..xxxx":27,"xxx..xxx":27,"xx.....x":26,"..x.x.x.":25,".x..x.x.":25,".x.xxxx.":25,"x.xx.x.x":25,".....xxx":24,"..xxxxx.":24,"x..x.xxx":24,"xx.x..xx":24,"xxxx.x..":24,"..xxxx..":23,".x.xx.xx":23,"xx...xxx":23,"xx..x.x.":23,"xxx...xx":23,"....x.x.":22,"...xxx.x":22,".x..x..x":22,"....xx.x":21,"x...xx.x":21,"x.xxxx..":21,"xx..xx.x":21,"xx.xx.x.":21,".x..xx.x":20,"x..x....":20,"x..xxx.x":20,"x.x.xxx.":20,"x.xx....":20,"xx..x.xx":20,"....x..x":19,"..xx..xx":19,"..xxxx.x":19,".x.xx.x.":19,".xxx.x.x":19,"x...x.x.":19,"x..x...x":19,"x..xxxx.":19,"...xx.xx":18,".xx.x.x.":18,"x...xxx.":18,"xx..x..x":18,".x.x..x.":17,".xx.x.xx":17,"x....xxx":17,"xx.x...x":17,"xxx....x":17,"xxx.x..x":17,"xxxx..x.":17,"...xxx..":16,"..x.x..x":16,"..xx....":16,"x.xxx.x.":16,"xx.x....":16,"xx.xx..x":16,"xxx.xx..":16,"....xx..":15,"..x.x.xx":15,".x.x.x..":15,".xxx....":15,"x..x..xx":15,"x.x.x...":15,"x.xx...x":15,"xx..x...":15,"xxx.....":15,"xxx.x...":15,"......x.":14,"...x.xxx":14,"..xxx..x":14,".x..x.xx":14,".x.x..xx":14,".xx.xxx.":14,"x...x.xx":14,"x.xxx..x":14,"xx.x..x.":14,"....xxx.":13,"...x...x":13,"..x.x...":13,"..xx.x.x":13,".xxxx.x.":13,".xxxxx..":13,"x.xx..x.":13,"x.xx.x..":13,"xx.x.x..":13,"....x.xx":12,"...xx..x":12,"..x.xx..":12,"..x.xx.x":12,".x..xxx.":12,".x.x....":12,".xx.xx.x":12,".xxx..xx":12,".xxx.xx.":12,"x......x":12,"x...xx..":12,"x.xxx...":12,"xx.xx...":12,"...x..x.":11,"...x.x.x":11,"...xx.x.":11,"..xxx.x.":11,"x..xxx..":11,"x.x.xx..":11,"xx..xxx.":11,"...x....":10,"...x.x..":10,"...xxxx.":10,"..x.xxx.":10,"..xxx...":10,".x..xx..":10,".x.x.xx.":10,".xxx...x":10,"x.x...x.":10,"xx.x.xx.":10,"..x...x.":9,"..xx...x":9,"..xx..x.":9,".x....xx":9,".x...xxx":9,".x..x...":9,".x.xx..x":9,"x..x.x..":9,"x.x...xx":9,"xx....x.":9,"....x...":8,"...x.xx.":8,"..xx.x..":8,".x...x.x":8,".x.x...x":8,".xx.x...":8,".xxxx..x":8,"x....x.x":8,"x..x.xx.":8,"x..xx.x.":8,"x.x.....":8,"x.x..x.x":8,"xxx..x.x":8,"..x...xx":7,"..x..x.x":7,".xx..x.x":7,".xx..xxx":7,".xxx.x..":7,".xxxx...":7,"x..xx...":7,"xx...x.x":7,"xx...xx.":7,".....x.x":6,"...x..xx":6,"..xx.xx.":6,".x.....x":6,".x.xxx..":6,"x.....x.":6,"x.x....x":6,"x.x..xxx":6,"..x.....":5,".x....x.":5,".xx.....":5,".xx...xx":5,".xx..xx.":5,".xx.xx..":5,".....x..":4,"...xx...":4,".x...x..":4,".x...xx.":4,".xx....x":4,".xx.x..x":4,".xxx..x.":4,"x....xx.":4,"x.x..x..":4,"x.x..xx.":4},
   "last": {"x.......":1103,"xx......":1061,"xxxx....":608,"xxxxxx..":410,"xxx.....":333,"xxxxx...":297,"xxxxxxxx":271,".x......":248,"xxxxxxx.":175,"x.x.....":121,"x.xx....":116,"xx.x....":115,"x..x....":102,".xxx....":93,".xx.....":78,"xxx.x...":66,"xxxx.x..":63,"..xx....":56,"x.xxx...":55,"xx..x...":55,"..x.....":53,"xx.xxx..":51,"x.x.x...":47,".xxxxx..":46,"x.xxxx..":45,"xx.xx...":45,".xxxx...":44,"xxxxxx.x":42,"..xxxx..":40,"xxxxx.xx":40,"x..xxx..":39,"xxx.xx..":37,".x.x....":35,"...x....":34,"xxxx.xxx":34,"xxxxx.x.":33,"...xxx..":32,"x...x...":32,"xx.xxxxx":31,"..xxx...":28,".xxxxxxx":28,"xx..xx..":28,"....xx..":26,"xxxx.xx.":26,".x..x...":25,"..x.x...":24,"x.x.xx..":23,"xx.x.x..":21,"xxx.xxx.":21,".xx.x...":20,"x...xx..":20,"x.xxxxx.":20,"....x...":19,"xxx.xxxx":18,".xxx.x..":17,".xxxxxx.":17,"x.x.x.x.":17,"...xx...":16,"x.xxxxxx":16,"..xxxxxx":15,"..xx.x..":14,"xxxx..x.":14,".x.x.x..":13,".x.xx...":13,".x.xxx..":13,"x..x.x..":13,"x..xx...":13,"x..xxxxx":13,"x.xx.x..":13,"xxx.x.x.":13,"xxxx..xx":13,"..x.xx..":12,"x.x.x.xx":12,"x.x.xxxx":12,"x.xxx.x.":12,"x.xx..xx":11,"xx..xxx.":11,"xx.xxx.x":11,"xxx.x.xx":11,"....xxxx":10,"..xxxxx.":10,".xxx.xx.":10,".xxx.xxx":10,"x.x.xx.x":10,"x.xx.xx.":10,"x.xxx.xx":10,"xx..x.x.":10,"xx..xxxx":10,"xx.xx.xx":10,"x...x.xx":9,"x.x.xxx.":9,"xx.x.xx.":9,"xxx.xx.x":9,"....xx.x":8,"...xx.x.":8,"..xx..xx":8,".xx.xx..":8,".xxxx.x.":8,"x...x..x":8,"x...xxx.":8,"....xxx.":7,"...x.x..":7,"...xxxxx":7,"..x.x.x.":7,".x.xxxxx":7,"x.xxxx.x":7,"xx....xx":7,"xx..x.xx":7,"xx.xx.x.":7,"..xxx.x.":6,".x..x.x.":6,".xx.xxx.":6,"x..xxxx.":6,"x.xx..x.":6,"x.xx.xxx":6,"xx.x.x.x":6,"xx.xxxx.":6,"...x.xx.":5,"..x.x.xx":5,"..xxx.xx":5,"..xxxx.x":5,".x.x.xxx":5,".x.xx.x.":5,".xx.x.xx":5,".xxx.x.x":5,"x..x.xx.":5,"x..x.xxx":5,"xx...x..":5,"xx..xx.x":5,"xxx..x..":5,"xxxx.x.x":5,"...x...x":4,"..x.xx.x":4,"..x.xxxx":4,".x....xx":4,".x..x.xx":4,".x..xx..":4,".x.xx.xx":4,"x.....xx":4,"x...xxxx":4,"x..x..x.":4,"x..xx.x.":4,"x..xx.xx":4,"x.x.x..x":4,"xx.x...x":4,"xx.x.xxx":4,"xxx...xx":4,"xxx..xx.":4,"xxx..xxx":4},
   "single": {"..xxxx..":62,"....xxxx":55,"xxxx....":47,"xxxxxxxx":46,"xxxxxx..":45,"..xxxxxx":39,"..xx....":35,"....xx..":34,"...xxx..":30,"......xx":28,"..xxxxx.":28,"....xxx.":27,"xxxxxxx.":27,"...xxxxx":26,".xxxxx..":26,"xxxxx...":26,"xx......":23,".xxxxxxx":22,".....xxx":21,"..xxx...":20,".xxxxxx.":17,"xxx.....":17,"....xx.x":12,".xxx....":12,"....x...":11,"...xxxx.":10,"xxxx.xxx":10,".....x.x":9,"x.xx....":9,".....xx.":8,".xxxx...":8,"xx.x....":8,"...x....":7,"...x.x..":7,"...xx...":7,"..xx.x..":7,"x.......":7,"xxxx.x..":7,"xxxx.xx.":7,"..x.x...":6,"..xx.xx.":6,".xx.....":6,"x.xxx...":6,"xx.xxx..":6,"xxxxxx.x":6,"....x.x.":5,"....x.xx":5,"...x..xx":5,"..x.....":5,".xxx.x..":5,"xxxxx.xx":5,"...xxx.x":4,"..x.xx..":4,"..xxxx.x":4,".x......":4,".x.xx...":4,"xx..xx..":4,"xx.xxxxx":4},
   "next": {
    ".......x": {"last":{"xxxx....":28,"xx......":26,"x.......":17,"xxx.....":14,"xxxxxx..":12,"xxxxxxxx":11,".x......":9,"xxxxx...":7,"xxxxxxx.":7,".xx.....":4,"..xxx...":3,".xxx....":3,"xx.x....":3,"xxx.x...":3,"xxxx.x..":3,"xxxx.xxx":3,"xxxxx.x.":3,"xxxxxx.x":3},"mid":{"xxxxxxxx":163,".xxxxxxx":26,"xx.xxxxx":19,"xxxxxx.x":19,"x.xxxxxx":18,"xxxx.xxx":14,"xxxxx.xx":14,"..xxxxxx":11,"xxxxxxx.":10,".xxx.xxx":9,".x.xxxxx":8,"...xxxxx":7,".x.x.x.x":7,"xx.x.xxx":7,"xxx.xxxx":7,".x..xxxx":6,"x..xxxxx":6,"x.xxx.xx":6,"xx.xxx.x":6,".x.xxx.x":5,"x......x":4,"x.xxxxx.":4,"xx.....x":4,"xx..xxxx":4,"xxx..xxx":4,"xxxx....":4,"xxxx.xx.":4,"..xxx.xx":3,".x.x....":3,".x.xx.x.":3,".x.xx.xx":3,".xx..x.x":3,"x.......":3,"x.x.x...":3,"x.x.x.xx":3,"xx...xxx":3,"xx.x....":3,"xx.x.x.x":3,"xxx...xx":3,"xxxx..xx":3,"xxxx.x..":3,"xxxxx..x":3,"xxxxx.x.":3,"xxxxxx..":3}},
    "......x.": {"mid":{"xxxxxxxx":6},"last":{"x.......":12,"xx......":4}},
    "......xx": {"mid":{"xxxxxxxx":200,"xxxxxx.x":16,".xxxxxxx":14,"x.xxxxxx":12,"xxxx.xxx":12,"xxxxx.xx":11,"x.xxx.xx":10,"xxxxxxx.":9,"xx.xxxxx":8,"xxx.xxxx":8,"xxxxxx..":7,"..xxxxxx":6,"xx..xx..":5,"xx.xx.xx":5,"xx......":4,"xxxx..xx":4,"....xxxx":3,"..x.xxxx":3,"..xx..xx":3,".xx.xxxx":3,"x.......":3,"x...xxxx":3,"x.xx..xx":3,"xx...xxx":3,"xx..xxxx":3,"xxx...xx":3,"xxxx...x":3,"xxxxx.x.":3},"last":{"xx......":54,"x.......":43,"xxxx....":41,"xxxxxx..":30,"xxxxx...":24,"xxxxxxxx":20,"xxx.....":17,".x......":15,"xxxxxxx.":15,".xx.....":4,"xx.xxx..":4,"xxxx.xxx":4,"..xx....":3,".xxxx...":3,"x.xxx...":3,"xx..xx..":3,"xx.x....":3,"xxxx.x..":3}},
    ".....x..": {"mid":{"x.x.x.x.":3,"xxxxxxxx":3},"last":{"x.......":4}},
    ".....x.x": {"last":{"xxxxxx..":4,".x......":3,"x.......":3,"xxx.....":3},"mid":{"xxxxxxxx":6,"xxxxxx.x":4,"x.xxx.xx":3,"xxx.xxxx":3}},
    ".....xx.": {"last":{"xx......":6,"x.......":5},"mid":{"xxxxxxxx":5,".....xxx":3}},
    ".....xxx": {"last":{"xx......":26,"x.......":17,"xxxxxxxx":11,"xxxx....":10,"xxx.....":9,"xxxxxx..":8,"xxxxx...":6,".x......":5,"xxxxxxx.":5,".xx.....":4,".xxx....":3,"x.x.....":3,"x.xx....":3,"x.xxxxx.":3,"xx.x....":3,"xx.xxxxx":3,"xxx.x...":3},"mid":{"xxxxxxxx":125,"xxxxxxx.":13,"xxxx.xxx":11,"xxxxx.xx":10,".xxx.xxx":8,".xxxxxxx":7,"xx.xxxxx":7,"xxxxxx.x":6,"x.xxxxxx":5,"xxx.xxxx":4,"..xxxxxx":3,"x....xxx":3,"x..xxxxx":3,"x.x.x.x.":3,"x.x.xxxx":3,"xxxx...x":3,"xxxx..xx":3,"xxxxxx..":3}},
    "....x...": {"mid":{"xxxxxxxx":4}},
    "....x..x": {"last":{"xxxxx...":3},"mid":{"xxxxxxxx":3}},
    "....x.x.": {"mid":{"xxxxxxxx":3}},
    "....x.xx": {"last":{"xx......":4,"xxxxxx..":4,"x.......":3,"xxxxx...":3},"mid":{"xxxxxxxx":15,"xxxxxx.x":5}},
    "....xx..": {"last":{"x.......":6},"mid":{"..xx....":3,"xx..xx..":3,"xxxxxxxx":3}},
    "....xx.x": {"last":{"xx......":8,"xxxx....":5,"..xx....":4,"....xx..":3,"x.......":3,"xxxxx...":3,"xxxxxxx.":3},"mid":{"xxxxxxxx":16,"xx.xxxxx":4,"xxxxxxx.":4,".x......":3,".x.xxxxx":3,"x.xxxxxx":3,"xxx.xxxx":3}},
    "....xxx.": {"last":{"x.......":4,"xxxx....":4},"mid":{"xxxxxxxx":5,"x.xxxxxx":4}},
    "....xxxx": {"last":{"xx......":60,"xxxx....":45,"x.......":43,"xxxxxx..":29,"xxxxxxxx":23,"xxx.....":22,"xxxxx...":18,"xxxxxxx.":16,".x......":7,".xxx....":5,"xx.xxx..":5,"xxxx.x..":5,".xx.....":4,"xx.x....":4,"xxxxx.x.":4,"xxxxxx.x":4,"..xx....":3,"x.x.x...":3,"x.xxx...":3,"x.xxxx..":3,"x.xxxxxx":3,"xx..x.x.":3,"xxx.xxx.":3,"xxxx.xxx":3},"mid":{"xxxxxxxx":254,"xxxxxx.x":19,"xxxxx.xx":18,"xx.xxxxx":16,"x.xxxxxx":15,"xxxx.xxx":15,".xxxxxxx":12,"xxx.xxxx":9,"xxxxxxx.":9,"x..xxxxx":7,"xx..xxxx":7,"xxxxx.x.":6,"..xxx.xx":5,".xxx.xxx":5,"xx.xx.xx":5,"xxxx..xx":5,"xxxxxx..":5,"....xxxx":4,"x...xxxx":4,"x.xxxx..":4,"xx......":4,"xxx.xx.x":4,"..xxxxxx":3,".x.xxx.x":3,"x.......":3,"x.x.xxxx":3,"xx.xx..x":3,"xx.xxx.x":3,"xxx....x":3,"xxxx....":3,"xxxx.xx.":3,"xxxxx...":3}},
    "...x...x": {"mid":{"xxxxxxxx":7},"last":{"..x.....":3}},
    "...x..x.": {"mid":{".x..x..x":3}},
    "...x..xx": {"last":{"xxxx....":4},"mid":{"xxxxxxxx":6}},
    "...x.x.x": {"mid":{"xxxxxxxx":3}},
    "...x.xxx": {"mid":{"xxxxxxxx":18,"xxxx.xxx":6,"xxxxxxx.":4,".xxxxxxx":3,"xxxxx.xx":3,"xxxxxx.x":3}},
    "...xx...": {"mid":{"xxxxxxxx":4}},
    "...xx..x": {"mid":{"xxxxxxxx":6}},
    "...xx.x.": {"last":{"x.......":3}},
    "...xx.xx": {"last":{"x.......":7,"xx......":5},"mid":{"xxxxxxxx":4,"x.xxxxxx":3,"xxxx.xxx":3}},
    "...xxx..": {"mid":{"..xxxxxx":3}},
    "...xxx.x": {"mid":{"xxxxxxxx":13,"xx.xxx.x":3,"xxxx.xxx":3},"last":{"x.......":7,".x......":3}},
    "...xxxx.": {"mid":{"xxxxxxxx":4},"last":{"x.......":3,"x.xx....":3}},
    "...xxxxx": {"mid":{"xxxxxxxx":97,".xxxxxxx":16,"xxxxxxx.":10,"xxxxxx.x":9,"xx.xxxxx":7,"xxxx.xxx":7,"xxxxx.xx":5,"xxxxxx..":5,"xxxx.xx.":4,"..xxxxxx":3,".xx.xxxx":3,"x.xxxxxx":3,"xx..xxxx":3,"xxx.xxxx":3,"xxxx..xx":3,"xxxx.x.x":3,"xxxxx..x":3},"last":{"xx......":29,"x.......":16,"xxxx....":14,"xxxxxx..":14,"xxxxx...":9,"xxxxxxxx":6,".x......":5,".xxx....":4,"x.x.....":4,"xxxxxxx.":4,"xx..x...":3,"xxx.....":3}},
    "..x.x...": {"mid":{"x.x...x.":3}},
    "..x.x..x": {"last":{"xx......":3}},
    "..x.x.x.": {"last":{"x.......":4},"mid":{"x...x.x.":3}},
    "..x.xxx.": {"last":{"xx......":4}},
    "..x.xxxx": {"mid":{"xxxxxxxx":4},"last":{"xx......":6,"xxxxx...":3}},
    "..xx....": {"mid":{"xxxxxxxx":4,"...xxxxx":3}},
    "..xx..xx": {"last":{"xx......":4,"xxxx....":3,"xxxxxx..":3},"mid":{"xxxxxxxx":4}},
    "..xx.xx.": {"mid":{"xxxxxxxx":3}},
    "..xx.xxx": {"mid":{"xxxxxxxx":14,".xxx.xxx":3,"xx.xxxxx":3,"xxxxxx.x":3},"last":{".x......":4,"x.......":4,"xx......":4}},
    "..xxx..x": {"mid":{"xxxxxxxx":4},"last":{"xx......":3}},
    "..xxx.x.": {"last":{"x.......":4}},
    "..xxx.xx": {"mid":{"xxxxxxxx":6,"x...xxx.":3,"x.xxxxxx":3},"last":{"x.......":6,"xx......":3}},
    "..xxxx..": {"mid":{"..xxxxxx":3}},
    "..xxxx.x": {"last":{"xx......":9,".x......":5,"x.......":5,"xxx.....":4,"xxxxxx..":3},"mid":{"xxxxxxxx":13}},
    "..xxxxx.": {"mid":{"xxxxxxxx":9,"xxx.xxxx":3},"last":{"x.......":4,"xx......":3}},
    "..xxxxxx": {"mid":{"xxxxxxxx":228,"xxxxxx.x":19,"x.xxxxxx":11,"xxxx.xxx":11,".xxxxxxx":7,"x...xxxx":7,"xx.xxxxx":7,"xxx.xxxx":7,"..xxxxxx":6,"xx..xxxx":6,"xxxxxxx.":6,"xxxxx.xx":5,"x.xxxxx.":4,"xx.xxx.x":4,"xxxx..xx":4,"xxx.xxx.":3,"xxxxx...":3,"xxxxxx..":3},"last":{"xx......":50,"x.......":46,"xxxxxx..":37,"xxxx....":36,"xxx.....":23,"xxxxxxxx":19,".x......":13,"xxxxx...":11,"xxxxxxx.":11,"..xxxx..":5,"x.x.....":5,"x.xx....":5,"xxxx.x..":4,".xxx....":3,"x.xxxx..":3,"xxx.xx..":3,"xxxxxx.x":3}},
    ".x......": {"mid":{"....xxxx":4}},
    ".x....xx": {"last":{"xx......":4}},
    ".x..x.x.": {"mid":{"x..x..x.":3,"xxxxxxxx":3}},
    ".x..xxxx": {"last":{"xx......":4},"mid":{"xxxxxxxx":7}},
    ".x.x..xx": {"last":{"x.......":3}},
    ".x.x.x..": {"last":{"x.......":3}},
    ".x.x.x.x": {"last":{".x......":5,"x.......":3,"x.xx....":3,"xx......":3},"mid":{".x.x.x.x":5,".x.x.xxx":4,".xxxxxx.":3}},
    ".x.x.xx.": {"last":{"x.......":3}},
    ".x.x.xxx": {"mid":{"xxxxxxxx":6,".x.x.x.x":3,".xxxxxxx":3}},
    ".x.xxx.x": {"last":{"xx......":3,"xxx.....":3}},
    ".x.xxxxx": {"mid":{"xxxxxxxx":18,".xxxxxxx":7,"x...xxxx":3,"xxx.xxxx":3,"xxxx.xxx":3,"xxxxxx.x":3},"last":{"x.......":6,"xx......":6,"xxxx....":6,"xxxxx...":5,"xxx.x...":3,"xxxxxx..":3,"xxxxxx.x":3,"xxxxxxx.":3,"xxxxxxxx":3}},
    ".xx.xxx.": {"mid":{"xxxxxxxx":3}},
    ".xx.xxxx": {"last":{"x.......":4,"x..x....":3,"xx......":3,"xxxx....":3},"mid":{"xxxxxxxx":11}},
    ".xxx..xx": {"last":{"xx......":5,"xxx.....":3}},
    ".xxx.x.x": {"mid":{"xxxxxxxx":3}},
    ".xxx.xxx": {"last":{"xx......":8,"x.......":5},"mid":{"xxxxxxxx":21,".xxx.xxx":6,"xx.xxxxx":4,"xxxxx.xx":4,"xxxxxx.x":4,"xxxxxxx.":4,".xxxxx.x":3}},
    ".xxxx...": {"mid":{"xxxxxxxx":3}},
    ".xxxx..x": {"last":{"xxx.....":3}},
    ".xxxx.x.": {"last":{"x.......":3}},
    ".xxxx.xx": {"mid":{"xxxxxxxx":7,"xxxx.xxx":3,"xxxxxx.x":3},"last":{"x.......":5,"xx......":3,"xxxxxx..":3}},
    ".xxxxx..": {"last":{"xxxx....":5},"mid":{"xxxxxxxx":5}},
    ".xxxxx.x": {"mid":{"xxxxxxxx":15,"xx.xxxxx":4,"xxx.xxxx":4,"..xxxxxx":3},"last":{"x.......":4,"xx......":3,"xx.xxx..":3,"xxxxx...":3}},
    ".xxxxxx.": {"last":{"x.......":6,"xx......":4,"xxxx....":4},"mid":{"xxxxxxxx":7,"xxx.xxxx":3}},
    ".xxxxxxx": {"mid":{"xxxxxxxx":190,"xx.xxxxx":25,"xxxx.xxx":19,"xxxxxx.x":18,".xxxxxxx":16,"xxx.xxxx":14,"x.xxxxxx":13,"xxxxxxx.":12,"xxxxx.xx":10,".xxx.xxx":7,"xxxx.x.x":4,"xxxxx..x":4,".xxxxxx.":3,"x..x..x.":3,"x..xxxxx":3,"x.xx..xx":3,"xx..xxxx":3,"xxx.x.xx":3,"xxxx...x":3,"xxxxxx..":3},"last":{"x.......":42,"xxxx....":26,"xx......":25,"xxx.....":16,"xxxxx...":15,"xxxxxxxx":14,"xxxxxx..":11,"xxxxxxx.":10,".x......":8,"..xxxx..":5,"xx.xxxxx":5,".xxx....":4,"x.x.....":4,"xx.xx...":4,"xxx.x...":4,"..xx....":3,".xx.....":3,".xxxx...":3,"x..x....":3,"x..xxx..":3,"xx.x....":3,"xxxx.x..":3,"xxxxxx.x":3}},
    "x.......": {"last":{"x.......":4}},
    "x.....xx": {"last":{".x......":4}},
    "x....xxx": {"mid":{"xxxxxxxx":3}},
    "x...x.x.": {"mid":{"..x.x...":4}},
    "x...x.xx": {"last":{".x......":4}},
    "x...xxxx": {"last":{"x.......":6,"xx......":4},"mid":{"xxxxxxxx":9}},
    "x..x....": {"mid":{"x..x....":3}},
    "x..x..x.": {"mid":{"x..x..x.":5,".x..x..x":3}},
    "x..xx..x": {"mid":{"x..xx..x":6,"xxxxxxxx":3},"last":{"xx......":5}},
    "x..xx.xx": {"mid":{"xxxxxxxx":4}},
    "x..xxx.x": {"last":{".x......":3},"mid":{"xxxxxxxx":5}},
    "x..xxxx.": {"last":{"x..x....":3}},
    "x..xxxxx": {"mid":{"xxxxxxxx":24,"xxx.xxxx":4},"last":{"x.......":7,"xxxxxxxx":3}},
    "x.x.x..x": {"mid":{"x..xx..x":3,"xxxxxxxx":3}},
    "x.x.x.x.": {"last":{"x.......":10,"xx......":4,"x.x.x.xx":3,"xx.x....":3},"mid":{"x.x.x.x.":8,"x.x.x.xx":5,"xxxxxxxx":4,"x.x.xx.x":3}},
    "x.x.x.xx": {"mid":{"..xxxxxx":3},"last":{".x......":4}},
    "x.x.xx.x": {"last":{"xx......":3}},
    "x.x.xxxx": {"mid":{"xxxxxxxx":14,"x.x.xxxx":3},"last":{"xx......":6,"x.......":3,"xxxx....":3,"xxxxxxxx":3}},
    "x.xx..x.": {"last":{"x.......":3,"xx......":3}},
    "x.xx..xx": {"last":{".x..x...":3}},
    "x.xx.xx.": {"last":{"x.......":3}},
    "x.xx.xxx": {"mid":{"xxxxxxxx":13,".xxxxxxx":3,"xxxxxx.x":3},"last":{"x.......":3}},
    "x.xxx...": {"mid":{"xxxxxxxx":3}},
    "x.xxx.x.": {"last":{"x.......":3}},
    "x.xxx.xx": {"mid":{"x.xxx.xx":15,"xxxxxxxx":13,"..xxxxxx":4,"x.xxxxxx":4,"xxxxx.xx":3,"xxxxxx.x":3},"last":{"x.......":8,"xx......":6}},
    "x.xxxx..": {"last":{"x.......":4}},
    "x.xxxx.x": {"last":{".x......":3,"x.......":3,"xx......":3},"mid":{"xxxxxxxx":5,"xxxxxx.x":3}},
    "x.xxxxx.": {"mid":{"xxxxxxxx":12},"last":{"x.......":8,"xxxx....":6}},
    "x.xxxxxx": {"mid":{"xxxxxxxx":90,"x.xxxxxx":12,"xx.xxxxx":9,"xxxx.xxx":8,".xxxxxxx":7,"xxx.xxxx":7,"xxxxx.xx":6,"xxxxxxx.":6,"xxxxxx.x":5,"..xxxxxx":3,"xx..xxxx":3},"last":{"x.......":24,"xx......":17,"xxxx....":13,"xxxxxxxx":12,"x..x....":5,"x.x.....":5,"x.xx....":4,"xxxxx...":4,"xxxxxx..":3,"xxxxxxx.":3}},
    "xx......": {"mid":{".......x":4,"....xxxx":4,"xxxxxxxx":3},"last":{"xx......":57,"x.......":26}},
    "xx.....x": {"mid":{"xxxxxxxx":5,"x.xxxxxx":3},"last":{"xxx.....":3}},
    "xx....xx": {"last":{"xx......":6,"x.......":3},"mid":{"xxxxxxxx":6,"x.xxxxxx":3}},
    "xx..xx..": {"last":{"xx......":4,"xx.x....":4,"x.......":3}},
    "xx..xx.x": {"last":{"xx......":3}},
    "xx..xxxx": {"mid":{"xxxxxxxx":13,"xx.xxxxx":4},"last":{"xx......":11,"x.......":10}},
    "xx.x.x.x": {"mid":{".x.x.x.x":3,".x.xxxxx":3},"last":{".x......":3}},
    "xx.x.xxx": {"last":{".x......":3,"xx......":3},"mid":{"xxxxxxxx":6}},
    "xx.xx.xx": {"mid":{"xxxxxxxx":8,"xxxxxx.x":3,"xxxxxxx.":3},"last":{".x......":4}},
    "xx.xxx..": {"last":{"x.......":4},"mid":{"xxxxxxxx":3}},
    "xx.xxx.x": {"last":{"xx......":8,"xx.x....":4,"x.......":3,"xxxx....":3,"xxxxxxxx":3},"mid":{"xxxxxxxx":11,"xx.xxx.x":8,"xxxx.xxx":5,"xxx.xxxx":3}},
    "xx.xxxx.": {"last":{"x.......":6},"mid":{"xxxxxxxx":6}},
    "xx.xxxxx": {"last":{"x.......":17,"xx......":16,"xxxx....":13,"xxxxxxxx":7,"xxxxx...":6,".x......":5,"x.x.....":5,"xxxxxx..":5,".xxxx...":4,"xxx.....":4,".xx.....":3,".xxx....":3,".xxxxx..":3,"x.xx....":3,"xx.xx...":3,"xxx.x...":3},"mid":{"xxxxxxxx":81,".xxxxxxx":12,"xx.xxxxx":9,"xxx.xxxx":9,"xx.xxx.x":7,"xxxxxx.x":7,"xxxxxxx.":6,"xxxx.xxx":5,"xxxx.x.x":4,"xxx.x.xx":3,"xxxxx...":3,"xxxxx.x.":3,"xxxxx.xx":3}},
    "xxx....x": {"last":{"xx......":4}},
    "xxx..xxx": {"mid":{"xxxxxxxx":7}},
    "xxx.x...": {"mid":{"xxxxxxxx":3},"last":{"xx......":3}},
    "xxx.x.x.": {"last":{"x.......":3},"mid":{"xxxxxxxx":4}},
    "xxx.x.xx": {"mid":{"xxxxxxxx":8},"last":{"x.......":3}},
    "xxx.xx..": {"mid":{"xxxxxxxx":3}},
    "xxx.xx.x": {"last":{"x.......":3}},
    "xxx.xxx.": {"mid":{"xxx.xxx.":7,"xxxxxxxx":5,"xxx.xx.x":3},"last":{"x.......":4}},
    "xxx.xxxx": {"last":{"xx......":15,"x.......":10,"xxxxx...":10,"xxxxxx..":5,"...xxx..":3,"xxx.....":3,"xxxxxxxx":3},"mid":{"xxxxxxxx":62,"xx.xxxxx":7,"xxxxx.xx":6,"xxxxxxx.":6,"xxx.xxxx":5,"xxxx.xxx":5,".xxxxxxx":4,"x.xxxxxx":4,"xx..xxxx":3,"xxxxxx.x":3}},
    "xxxx....": {"last":{"x.......":3,"xx......":3,"xxxx....":3},"mid":{"..xxxxx.":3}},
    "xxxx...x": {"last":{"xx......":5,"x.......":3,"xxxxxx..":3},"mid":{"xxxxxxxx":7,".xxxxxxx":4}},
    "xxxx..xx": {"last":{"xx......":6,"x.......":5,"xxx.....":4,"xxxx....":4,".x......":3,"xxxxx...":3,"xxxxxx..":3},"mid":{"xxxxxxxx":11,"xx..xxxx":3}},
    "xxxx.x..": {"mid":{"xxxxxxxx":4},"last":{"x.......":4}},
    "xxxx.x.x": {"last":{"x.......":3,"xx......":3},"mid":{"xxxxxxxx":7}},
    "xxxx.xx.": {"last":{"xx......":4},"mid":{"xxxxxxxx":7}},
    "xxxx.xxx": {"mid":{"xxxxxxxx":71,".xxxxxxx":18,"xxxx.xxx":14,"xx.xxxxx":12,"xxxxx.xx":11,"xxxxxx.x":11,"xxx.xxxx":8,".xxx.xxx":6,"x.xxxxxx":5,"xx.xxx.x":5,"..xxxxxx":4,".xxxxx.x":3,"x..xxxxx":3,"xxxxx.x.":3,"xxxxxxx.":3},"last":{"x.......":24,"xx......":19,"xxxx....":14,"xxxxxx..":8,"xx.x....":7,"xxx.....":5,"xxxxx...":5,".x......":3,"x..x....":3,"x.xx....":3}},
    "xxxxx...": {"mid":{"xxxxxxxx":8,"....xxxx":3,".xxxxxxx":3},"last":{"xx......":3}},
    "xxxxx..x": {"last":{"xx......":5,"x.......":3},"mid":{"xxxxxxxx":7,".xxxxxxx":4,"xxxxx.xx":3}},
    "xxxxx.x.": {"last":{"x.......":9,"xx......":7,"x..x....":4},"mid":{"xxxxxxxx":8,"x...x...":3}},
    "xxxxx.xx": {"last":{"xx......":23,"x.......":21,"xxxx....":9,"xxxxx...":8,".x......":6,"xxx.....":6,"xxxxxx..":6,"xxxxxxxx":6,".xxx....":4,"x.xx....":4,"..xx....":3,"x.x.x...":3,"xxx.x...":3},"mid":{"xxxxxxxx":53,"xxx.xxxx":9,"xxxx.xxx":8,".xxxxxxx":7,"x.xxx.xx":7,"x.xxxxxx":7,"xxxxx.xx":7,"xx.xxxxx":6,"xxxxxx.x":5,"..xxxxxx":4,"xxxxxx..":4,"...xxxxx":3,".xx.xxxx":3,".xxxxx.x":3,"x.x.x.x.":3,"xxxxxxx.":3}},
    "xxxxxx..": {"mid":{"xxxxxxxx":10,"....xxxx":5,".xxxxxxx":4,"xxxxxxx.":3},"last":{"x.......":18,"xx......":7,"xxxxxx..":6,"xxxx....":4}},
    "xxxxxx.x": {"mid":{"xxxxxxxx":74,"xxxx.xxx":19,"xxxxxx.x":14,"xxxxx.xx":10,"xx.xxxxx":9,"xxxxxxx.":9,"xxx.xxxx":7,".xxxxxxx":6,"x.xxxxxx":5,"..xxxxxx":4,"x.xx.xxx":4,"xxxx.xx.":4,"....xxxx":3,".x.xxxxx":3,"xxxxxx..":3},"last":{"x.......":24,"xx......":21,"xxxx....":8,"xxxxx...":8,"xxxxxxx.":8,".x......":7,".xxx....":5,"xx.x....":4,"xxxxxx..":4,"xxxxxxxx":4,"..x.....":3,"..xx....":3,".xx.....":3,"x.xx.x..":3,"xx..x...":3}},
    "xxxxxxx.": {"mid":{"xxxxxxxx":47,"x.xxxxxx":12,"xx.xxxxx":9,"xxxxxxx.":9,"xxxxx.xx":6,"xxx.xxxx":5,"xxxx.xxx":5,".xxxxxxx":4,"x.......":4,"xxxxxx.x":4,"..xxxxxx":3,"x.x.x..x":3,"x.xx.xx.":3,"x.xx.xxx":3,"x.xxxxx.":3},"last":{"x.......":29,"xx......":9,"xxxx....":9,"xxxxxx..":8,"xxxxx...":5,"xxxxxxxx":5,".x......":4,"xx.x....":4,"xxx.....":4,"x..x....":3,"x.xx.x..":3}},
    "xxxxxxxx": {"last":{"x.......":269,"xx......":247,"xxxx....":188,"xxxxxx..":124,"xxx.....":106,"xxxxx...":89,"xxxxxxxx":83,"xxxxxxx.":55,".x......":26,"x.xx....":19,"xxxx.x..":18,"x.x.....":17,"xx.x....":16,".xxxxxxx":14,"xxx.x...":14,".xxx....":13,"xx.xx...":12,".xxxxx..":11,"x..x....":11,"x.xxx...":11,"xxx.xx..":11,".xxxx...":10,"xxxx.xx.":10,"..xx....":9,"xx..x...":9,"xxxxx.x.":9,"xxxxx.xx":9,".xx.....":8,"xxxxxx.x":8,"xx.xxx..":7,"xxx.xxxx":7,"..xxxx..":6,".xxxxxx.":5,"x..xxx..":5,"x.x.x.x.":5,"x.xxxx..":5,"xxx.xxx.":5,"xxxx.xxx":5,"...xx...":4,"..x.....":4,"..xxx...":4,"x...x...":4,"x...xx..":4,"x.x.x...":4,"xx.x.x..":4,".xx.x...":3,".xxx.x..":3,".xxxx.x.":3,"x..xx...":3,"x.x.xx..":3,"x.xxxxx.":3,"x.xxxxxx":3,"xx..xxx.":3,"xx.xxxxx":3,"xxxx..xx":3},"mid":{"xxxxxxxx":1325,"xxxxxxx.":97,"xxxxxx.x":91,"xx.xxxxx":85,"x.xxxxxx":83,"xxxxx.xx":79,"xxxx.xxx":75,".xxxxxxx":68,"xxx.xxxx":58,"xxxxxx..":28,"x.xxx.xx":18,"xxxxx.x.":17,"xx.xxx.x":15,".xxx.xxx":14,"xx..xxxx":14,"xxxxx..x":14,"x..xxxxx":13,"xxxx..xx":13,"..xxxxxx":12,"xx.xx.xx":12,"xxx.xxx.":12,".xxxxx.x":11,"x.xxxxx.":11,"x.x.xxxx":10,"xxxxx...":10,"xxx.x.xx":9,"xxxx...x":9,"...xxxxx":8,".x.x.xxx":8,"x...xxxx":8,"x.x.x.x.":8,"x.xx.xxx":8,"x.xxxx.x":8,".x.xxxxx":7,"xx....xx":7,"xxxx.xx.":7,".xxxx.xx":6,".xxxxxx.":6,"xx.....x":6,"xx..xx..":6,"xx.x.x.x":6,"xxx.x.x.":6,"x.x.x.xx":5,"x.xx..xx":5,"xx.xxx..":5,"xx.xxxx.":5,"xxx.xx..":5,"xxxx.x.x":5,"..x.x.x.":4,"..x.xxxx":4,".xx.xxxx":4,"x...x...":4,"x..x...x":4,"xx..x.x.":4,"xx.x..xx":4,"xxx.x..x":4,"xxx.xx.x":4,"xxxx....":4,"xxxx..x.":4,"....xxxx":3,".x.xxx.x":3,".x.xxxx.":3,".xxxx.x.":3,"x.....xx":3,"x...x..x":3,"x..xx..x":3,"x.x.x..x":3,"x.xx...x":3,"x.xx.x.x":3,"xx.x.xxx":3,"xxx.....":3,"xxx..xxx":3,"xxx.x...":3}}
   },
   "touched": [1082,2899,1715,1106,665,390,235,449]
  },
  "ref": {
   "phrases": 8541,
   "notes": 158660,
   "interval": [
    4.3,
    28.3,
    28.5,
    17.5,
    9.3,
    6.1,
    1.4,
    2,
    0.9,
    0.8,
    0.4,
    0.2,
    0.3,
    0.2
   ],
   "up": 47.8,
   "leapReverse": 67.2,
   "chordTone": {
    "s": {
     "maj": 68.3,
     "min": 51.9,
     "dom": 51.6
    },
    "w": {
     "maj": 65.9,
     "min": 53.7,
     "dom": 51.2
    },
    "o": {
     "maj": 63,
     "min": 49.5,
     "dom": 46.2
    }
   },
   "firstDeg": {
    "maj": {
     "3": 12.6,
     "5": 20.9,
     "6": 8.2,
     "7": 10.6,
     "9": 9.4,
     "11": 4.6,
     "R": 12.1,
     "#9": 6.9,
     "#11": 5.7,
     "b7": 3.8,
     "b13": 2.7,
     "b9": 2.5
    },
    "min": {
     "3": 2.8,
     "5": 17.7,
     "7": 4.4,
     "9": 9.8,
     "11": 11.7,
     "13": 7.1,
     "R": 14.5,
     "b3": 9.7,
     "b7": 9.4,
     "#11": 5,
     "b13": 4.3,
     "b9": 3.7
    },
    "dom": {
     "3": 8.5,
     "5": 15.2,
     "7": 5.1,
     "9": 9.1,
     "11": 7.7,
     "13": 8.2,
     "R": 16,
     "b7": 8.6,
     "b13": 5.8,
     "#9": 5.7,
     "b9": 5.2,
     "#11": 4.9
    }
   },
   "finalDeg": {
    "maj": {
     "3": 16.3,
     "5": 24.1,
     "6": 9.4,
     "7": 6.7,
     "9": 6.7,
     "11": 3,
     "R": 25,
     "b7": 2.5,
     "#9": 1.9,
     "#11": 1.9,
     "b9": 1.4,
     "b13": 1.2
    },
    "dom": {
     "3": 10.5,
     "5": 16.6,
     "7": 2.2,
     "9": 8.1,
     "11": 7.4,
     "13": 6.8,
     "R": 23.9,
     "b7": 10.7,
     "#9": 4,
     "b9": 3.6,
     "#11": 3.4,
     "b13": 2.9
    },
    "min": {
     "3": 1.9,
     "5": 16.5,
     "7": 3.4,
     "9": 7.2,
     "11": 12.7,
     "13": 7,
     "R": 20.1,
     "b3": 15.3,
     "b7": 7.6,
     "#11": 3.2,
     "b9": 2.6,
     "b13": 2.5
    }
   },
   "finalBeats": {
    "<0.75": 61.4,
    "0.75-1.5": 27.2,
    "1.5-3": 10,
    "3+": 1.4
   },
   "contour": {
    "down": 52.7,
    "up": 39.4,
    "flat": 7.9
   },
   "peak": [
    53.9,
    24.4,
    21.7
   ],
   "ambitus": {
    "8-12": 29.7,
    "13-17": 26.6,
    "18+": 24.2,
    "5-7": 11.9,
    "0-4": 7.6
   },
   "count": {
    "9-16": 29.7,
    "17-32": 27.7,
    "5-8": 18.5,
    "33+": 14.7,
    "1-4": 9.4
   },
   "touched": {
    "1": 12.7,
    "2": 33.9,
    "3": 20.1,
    "4": 12.9,
    "5": 7.8,
    "6": 4.6,
    "7": 2.8,
    "8": 5.3
   },
   "gapBeats": {
    "1-2": 35,
    "2-4": 34.9,
    "<1": 15.8,
    "4-8": 13.1,
    "8+": 1.3
   },
   "into": {
    "0": 3.4,
    "1": 33.2,
    "2": 25.7,
    "3-4": 23.4,
    "5+": 14.3
   },
   "midDensityByTempo": {
    "180-220": 5.03,
    "140-180": 5.77,
    "100-140": 5.15,
    "220+": 5.62,
    "<100": 5.63
   },
   "ambitusByCount": {
    "2-3": [
     2,
     4,
     6
    ],
    "4-5": [
     5,
     7,
     9
    ],
    "6-8": [
     7,
     9,
     12
    ],
    "9-12": [
     9,
     11,
     14
    ],
    "13-20": [
     11,
     13,
     17
    ],
    "21+": [
     15,
     18,
     22
    ]
   },
   "timing": {
    "<120": {
     "on": 0.099,
     "off": 0.57,
     "n": 2214
    },
    "120-160": {
     "on": 0.098,
     "off": 0.589,
     "n": 6906
    },
    "160-200": {
     "on": 0.092,
     "off": 0.602,
     "n": 8698
    },
    "200-260": {
     "on": 0.061,
     "off": 0.573,
     "n": 19664
    },
    "260+": {
     "on": 0.041,
     "off": 0.529,
     "n": 24911
    }
   },
   "loud": {
    "on": -0.95,
    "off": -0.82,
    "first": 0.01,
    "last": -3.24,
    "top": 1.01
   },
   "subdiv": {
    "<80": {
     "solos": 27,
     "eighth": 20,
     "triplet": 2.6,
     "tripletPart": 1.4,
     "sixteenth": 20.5,
     "finer": 55.5,
     "phraseFast": 80.1,
     "phraseMixed": 17.8,
     "phrasePlain": 2.2
    },
    "80-100": {
     "solos": 15,
     "eighth": 31.1,
     "triplet": 5.5,
     "tripletPart": 1.9,
     "sixteenth": 32,
     "finer": 29.5,
     "phraseFast": 57.6,
     "phraseMixed": 35.8,
     "phrasePlain": 6.6
    },
    "100-120": {
     "solos": 20,
     "eighth": 47.3,
     "triplet": 7.1,
     "tripletPart": 1.5,
     "sixteenth": 24.6,
     "finer": 19.6,
     "phraseFast": 32.7,
     "phraseMixed": 45.8,
     "phrasePlain": 21.5
    },
    "120-140": {
     "solos": 53,
     "eighth": 57.2,
     "triplet": 6.1,
     "tripletPart": 1.3,
     "sixteenth": 19.6,
     "finer": 15.8,
     "phraseFast": 23.8,
     "phraseMixed": 40.9,
     "phrasePlain": 35.4
    },
    "140-170": {
     "solos": 45,
     "eighth": 67.8,
     "triplet": 3.8,
     "tripletPart": 1.1,
     "sixteenth": 16.3,
     "finer": 11,
     "phraseFast": 18.3,
     "phraseMixed": 35.9,
     "phrasePlain": 45.8
    },
    "170-210": {
     "solos": 56,
     "eighth": 79.1,
     "triplet": 3.8,
     "tripletPart": 0.9,
     "sixteenth": 11.5,
     "finer": 4.7,
     "phraseFast": 7.7,
     "phraseMixed": 28.1,
     "phrasePlain": 64.2
    },
    "210+": {
     "solos": 131,
     "eighth": 87.5,
     "triplet": 3.5,
     "tripletPart": 0.9,
     "sixteenth": 7.4,
     "finer": 0.7,
     "phraseFast": 0.9,
     "phraseMixed": 15.6,
     "phrasePlain": 83.5
    }
   },
   "sixteenthShapes": {
    "12": 7.2,
    "23": 5.3,
    "34": 10.3,
    "123": 6.5,
    "124": 8.5,
    "134": 7.2,
    "234": 19.2,
    "1234": 35.7
   },
   "tripletRun": {
    "1": 91.1,
    "2": 6.1,
    "3": 2.8
   },
   "ideas": {
    "n": 11957,
    "kinds": {
     "lick": 51.9,
     "line": 32,
     "melody": 6.6,
     "rhythm": 3,
     "expressive": 2.9,
     "fragment": 1.8,
     "theme": 1.4
    },
    "varied": 23.5,
    "variedPrev": 83.7,
    "glued": 13.8,
    "size": {
     "lick": {
      "notes": [
       5,
       8,
       11
      ],
      "beats": [
       2.7,
       4.4,
       6.8
      ],
      "ambitus": 9,
      "distinct": 5
     },
     "line": {
      "notes": [
       12,
       18,
       27
      ],
      "beats": [
       4.5,
       7.7,
       12.6
      ],
      "ambitus": 15,
      "distinct": 11
     },
     "melody": {
      "notes": [
       6,
       8,
       12
      ],
      "beats": [
       3.3,
       5.5,
       8.5
      ],
      "ambitus": 10,
      "distinct": 6
     },
     "rhythm": {
      "notes": [
       6,
       12,
       20
      ],
      "beats": [
       3.5,
       6.6,
       11.1
      ],
      "ambitus": 4,
      "distinct": 3
     }
    },
    "variation": {
     "n": 2797,
     "sameLength": 24.1,
     "sameContour": 59.3,
     "exact": 23.9,
     "sameRhythm": 52.3,
     "shift": {
      "0": 25,
      "1-2": 29.7,
      "3-4": 16.3,
      "5-7": 15.2,
      "8+": 13.8
     },
     "up": 35.8,
     "down": 39.3,
     "same": 25,
     "dist": {
      "더 멀리": 27.8,
      "<1마디": 25.2,
      "2마디": 16.9,
      "1마디": 15.8,
      "1.5마디": 14.3
     }
    }
   }
  }
  });
})(typeof window !== 'undefined' ? window : globalThis);
