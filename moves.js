// How each exercise moves, and how to do it in short steps.
// A picture in exercises.js shows one pose. Here is the other one, part by part in the same order; 0 means "does not move".
import { draw } from './exercises.js';
const { P, M, H, C, D, B, W } = draw;
const z = n => Array(n).fill(0);

/* ---------- poses used more than once ---------- */
const UP = [H(30, 8), P('27,15 25,34'), P('25,34 27,46 25,58')];           // standing, from a bent-over lift
const UPS = [H(29, 8), P('27,15 26,33'), P('26,33 26,58')];                 // the same with straight legs
const LO = P('26,21 27,33 29,47'), HI = P('26,21 27,33 37,22');             // curl: arm down, arm up
const PRESSED = P('22,37 29,43 22,31');                                     // lying, weight at the chest
const FSQ = [H(29, 19), P('28,25 19,43'), P('19,43 40,42 31,57')], FST = [H(30, 7), P('29,13 29,34'), P('29,34 33,46 31,57')];
const HANG = P('17,15 23,24 29,33 35,24 41,15');
const LEGPRESS = [0, 0, M('36,26 48,40'), 0, 0, P('22,47 29,30 42,33')];
const KNEES = P('26,57 26,45 32,36 38,45 38,57');
const step = x => [H(x + 1, 7), P(`${x + 1},13 ${x},34`), P(`${x},34 ${x + 4},46 ${x + 2},57`), P(`${x},34 ${x},46 ${x - 3},57`), P(`${x + 1},17 ${x + 4},31`), B(x + 4, 34)];

/* name: [the other pose, (the first pose, when it is not the picture)] or { seq: [poses in order] } */
const GYM = {
  'Deadlift': [[...UP, P('28,16 31,36'), W(31, 40, 8)]],
  'Barbell row': [[...z(3), P('40,25 41,36 40,48'), W(41, 49, 6)]],
  'Dumbbell row': [[...z(7), P('37,26 36,37 37,49'), B(37, 52)]],
  'T-bar row': [[...z(3), M('60,57 33,51'), W(43, 53, 6), P('40,25 39,37 35,51')]],
  'Weighted pull-up': [[0, H(29, 22), HANG, P('29,33 29,47'), P('29,47 22,52 25,61'), M('30,47 37,49'), W(37, 55, 6)]],
  'Straight-arm pulldown': [[0, M('43,4 34,39'), ...z(3), P('26,21 33,40')], [0, M('43,4 45,13'), ...z(3), P('26,21 45,14')]],
  'Dumbbell pullover': [[...z(6), P('20,37 21,18'), B(21, 15)]],
  'Shrug': [[...z(3), P('22,33 24,15 40,15 42,33'), B(21, 36), B(43, 36)]],
  'Back extension': [[0, 0, H(54, 55), P('11,53 34,37 48,52')]],
  'Bench press': [[...z(6), PRESSED, W(22, 28)]],
  'Incline bench press': [[...z(6), P('20,27 24,37 27,25'), W(28, 22, 6)]],
  'Decline bench press': [[...z(6), P('22,40 29,46 22,34'), W(22, 31, 6)]],
  'Dumbbell bench press': [[...z(6), PRESSED, B(22, 28)]],
  'Incline dumbbell press': [[...z(6), P('20,27 24,37 27,25'), B(28, 22)]],
  'Dumbbell fly': [[0, 0, 0, P('25,14 21,36 43,36 39,14'), B(24, 11), B(40, 11)]],
  'Cable fly': [[0, 0, M('4,8 29,32'), M('60,8 35,32'), ...z(3), P('29,33 22,21 42,21 35,33')]],
  'Push-up': [[0, P('9,55 46,49'), H(53, 46), P('44,49 35,49 44,57')]],
  'Weighted dip': [[...z(4), H(29, 20), P('13,31 6,22 29,28 52,22 45,31'), P('29,28 29,46'), P('29,46 21,50 24,60'), M('29,47 34,50'), W(34, 55, 5)]],
  'Overhead press': [[M('8,26 56,26'), M('11,20 11,32'), M('53,20 53,32'), ...z(3), P('21,27 19,37 32,26 45,37 43,27')]],
  'Dumbbell shoulder press': [[0, 0, P('19,26 17,37 32,27 47,37 45,26'), B(18, 23), B(46, 23)]],
  'Arnold press': [[0, 0, P('19,6 17,18 28,20 36,20 47,18 45,6'), B(18, 3), B(46, 3)]],
  'Dumbbell lateral raise': [[...z(3), P('22,40 32,21 42,40'), B(21, 43), B(43, 43)]],
  'Cable lateral raise': [[0, M('6,55 36,41'), ...z(3), P('26,34 32,20 37,40')]],
  'Front raise': [[...z(3), P('26,21 29,41'), B(30, 43)]],
  'Dumbbell rear delt fly': [[0, P('24,46 20,31 44,31 40,46'), 0, 0, B(23, 49), B(41, 49)]],
  'Upright row': [[...z(3), P('27,41 24,31 32,20 40,31 37,41'), M('16,42 48,42')]],
  'Landmine press': [[M('60,58 31,22'), W(35, 27, 5), ...z(3), P('26,21 26,31 32,23')], [M('60,58 47,13'), W(49, 19, 5), ...z(3), P('26,21 36,18 46,14')]],
  'Squat': [[0, H(30, 7), P('28,14 27,34'), P('27,34 30,46 29,57'), W(23, 15, 6)], [0, H(32, 20), P('28,26 17,44'), P('17,44 36,42 29,57'), W(23, 26, 6)]],
  'Front squat': [[0, ...FST, P('29,16 34,23 41,20'), W(42, 17, 6)], [0, ...FSQ, P('28,28 33,35 40,32'), W(41, 29, 6)]],
  'Goblet squat': [[0, ...FST, P('29,17 34,26 39,20'), D('M40,13 V23', 'w')], [0, ...FSQ, P('28,29 33,38 38,32'), D('M39,25 V35', 'w')]],
  'Smith machine squat': [[0, 0, H(33, 8), P('29,14 29,34'), P('29,34 35,46 33,57'), W(24, 15, 6)], [0, 0, H(33, 21), P('29,27 20,45'), P('20,45 40,43 33,57'), W(24, 28, 6)]],
  'Romanian deadlift': [[...UPS, P('28,16 31,34'), W(31, 37, 6)]],
  'Sumo deadlift': [[H(32, 6), P('32,12 32,30'), P('13,57 20,43 32,30 44,43 51,57'), P('27,38 27,15 37,15 37,38'), M('4,39 60,39'), M('6,31 6,47'), M('58,31 58,47')],
    [H(32, 19), P('32,25 32,40'), P('13,57 14,42 32,40 50,42 51,57'), P('27,49 27,28 37,28 37,49'), M('4,50 60,50'), M('6,42 6,58'), M('58,42 58,58')]],
  'Good morning': [[...UPS, W(21, 17, 6)]],
  'Hip thrust': [[0, 0, H(12, 25), P('18,31 32,46 49,36 50,57'), W(32, 39, 6)]],
  'Glute bridge': [[0, 0, P('15,55 35,55 45,38 49,57')]],
  'Bulgarian split squat': [[0, 0, H(33, 5), P('33,11 32,31'), P('32,31 43,43 43,57'), P('32,31 26,47 12,42'), P('33,15 36,29'), B(36, 32)],
    [0, 0, H(33, 15), P('33,21 29,41'), P('29,41 46,43 43,57'), P('29,41 22,56 12,42'), P('33,25 36,39'), B(36, 42)]],
  'Lunge': [[0, ...step(15)]],
  'Step-up': [[0, H(43, 4), P('42,10 41,25'), P('41,25 45,33 43,41'), P('41,25 38,33 38,41'), P('42,14 48,22')]],
  'Seated leg curl': [[...z(4), P('19,42 38,42 52,40'), C(53, 45)]],
  'Seated calf raise': [[...z(4), P('18,40 40,36 38,49 44,57'), M('30,30 48,30')]],
  'Hip adduction machine': [[M('29,40 29,52'), M('35,40 35,52'), 0, 0, 0, KNEES]],
  'Cable glute kickback': [[0, M('6,56 30,55'), ...z(4), P('28,36 32,58')]],
  'Kettlebell swing': [[H(45, 21), P('39,26 19,36'), P('20,58 19,36 32,58'), P('37,28 27,44'), C(24, 48, 5)]],
  'Sled push': [[0, 0, 0, P('18,36 16,47 7,57'), P('18,36 29,45 23,57')]],
  'Biceps curl': [[...z(3), LO, W(31, 48, 6)], [...z(3), HI, W(38, 20, 6)]],
  'Dumbbell curl': [[...z(3), LO, B(31, 48)], [...z(3), HI, B(39, 20)]],
  'Hammer curl': [[...z(3), LO, D('M31,40 V52', 'w')], [...z(3), HI, D('M39,15 V27', 'w')]],
  'Preacher curl': [[...z(6), P('19,24 35,36 48,45'), W(51, 43, 5)]],
  'Incline dumbbell curl': [[...z(6), P('19,27 22,44 23,57'), B(23, 59)]],
  'Cable curl': [[0, M('58,56 30,47'), ...z(3), LO], [0, M('58,56 38,23'), ...z(3), HI]],
  'Reverse curl': [[...z(3), LO, W(31, 51, 5)], [...z(3), HI, W(40, 25, 5)]],
  'Wrist curl': [[...z(6), W(46, 41, 4)], [...z(6), W(45, 30, 4)]],
  'Triceps extension': [[0, 0, 0, P('28,25 31,9 33,-2'), B(33, -2)]],
  'Skull crusher': [[...z(6), P('22,37 25,20 24,5'), W(24, 1, 5)]],
  'Close-grip bench press': [[...z(6), P('22,37 30,41 22,32'), W(22, 27, 6)], [...z(6), P('22,37 23,27 22,17'), W(22, 12, 6)]],
  'Sit-up': [[0, 0, P('30,55 11,55'), H(5, 53), P('12,52 24,49')], [0, 0, P('30,55 29,34'), H(30, 27), P('29,37 42,38')]],
  'Crunch': [[0, 0, D('M32,55 Q22,55 12,54'), H(6, 52)]],
  'Ab crunch machine': [[0, 0, M('32,12 32,28'), H(23, 11), D('M22,17 Q20,29 21,41'), 0, P('22,21 31,22')], [0, 0, M('42,21 40,37'), H(36, 21), D('M33,26 Q19,28 21,41'), 0, P('32,28 40,32')]],
  'Cable crunch': [[M('58,58 58,5 42,5 38,17'), H(27, 20), D('M23,25 Q19,34 19,44'), 0, P('24,27 37,17')], [M('58,58 58,5 42,5 45,34'), H(42, 43), D('M36,38 Q22,28 19,44'), 0, P('35,38 44,34')]],
  'Hanging leg raise': [[0, 0, 0, P('26,38 27,62')]],
  "Captain's chair knee raise": [[...z(5), P('20,40 22,51 22,62')]],
  'Ab wheel rollout': [[0, P('8,57 21,57 19,41 33,31'), H(39, 27), P('33,31 37,50'), C(38, 52, 6)]],
  'Russian twist': [[...z(4), P('19,36 23,49'), W(24, 53, 5)]],
  'Dumbbell side bend': [[H(32, 11), D('M32,17 Q32,28 32,39'), 0, P('33,19 42,34'), B(42, 37), P('31,19 20,14 28,8')]],
  'Cable woodchop': [[0, M('5,8 46,37'), ...z(3), P('32,20 46,36'), P('32,24 46,36')]],

  'Pendlay row': [[...z(4), P('42,30 32,28 40,38'), W(40, 42, 7)]],
  'Rack pull': [[0, 0, ...UP, P('28,16 32,35'), W(32, 38, 7)]],
  'Barbell shrug': [[...z(3), P('20,33 24,15 40,15 44,33'), M('6,33 58,33'), M('9,26 9,40'), M('55,26 55,40')]],
  'Close-grip lat pulldown': [[M('50,58 50,8 26,8 26,28'), M('20,28 32,28'), ...z(4), P('22,28 15,38 26,30 37,38 30,28')]],
  'One-arm lat pulldown': [[M('50,58 50,8 32,8 34,28'), M('30,28 38,28'), ...z(4), P('24,31 33,40 34,28')]],
  'One-arm cable row': [[0, 0, M('42,38 56,42'), ...z(3), P('18,31 29,37 42,38')]],
  'Incline chest press machine': [[...z(5), P('22,27 25,37 33,24'), M('33,16 33,31'), M('33,24 56,32 56,58')]],
  'Smith machine bench press': [[...z(7), PRESSED, W(22, 28)]],
  'Incline dumbbell fly': [[...z(6), P('20,27 29,34 37,28'), B(38, 25)]],
  'Low-to-high cable fly': [[0, 0, M('4,56 14,37'), M('60,56 50,37'), ...z(3), P('14,37 23,21 41,21 50,37')], [0, 0, M('4,56 26,13'), M('60,56 38,13'), ...z(3), P('26,13 24,21 40,21 38,13')]],
  'High-to-low cable fly': [[0, 0, M('4,6 10,13'), M('60,6 54,13'), ...z(3), P('10,13 21,21 43,21 54,13')], [0, 0, M('4,6 28,37'), M('60,6 36,37'), ...z(3), P('28,37 22,21 42,21 36,37')]],
  'Seated overhead press': [[M('8,27 56,27'), M('11,21 11,33'), M('53,21 53,33'), 0, 0, P('21,27 19,38 32,27 45,38 43,27')]],
  'Smith machine shoulder press': [[0, 0, M('8,27 56,27'), 0, 0, P('21,27 19,38 32,27 45,38 43,27')]],
  'Push press': [[M('8,28 56,28'), M('11,22 11,34'), M('53,22 53,34'), H(32, 20), P('21,28 19,39 32,27 45,39 43,28'), P('32,26 32,40'), P('24,58 20,48 32,40 44,48 40,58')],
    [M('8,3 56,3'), M('11,-3 11,9'), M('53,-3 53,9'), H(32, 14), P('21,4 22,17 32,21 42,17 43,4'), P('32,20 32,35'), P('24,58 25,46 32,35 39,46 40,58')]],
  'Cable front raise': [[0, M('6,55 29,41'), ...z(3), P('26,21 29,41')]],
  'Cable rear delt fly': [[0, 0, M('4,8 37,28'), M('60,8 27,28'), ...z(3), P('27,28 32,21 37,28')]],
  'Box squat': [[0, 0, 0, H(33, 7), P('31,14 30,34'), P('30,34 34,46 32,57'), W(26, 15, 6)], [0, 0, 0, H(37, 18), P('32,23 19,39'), P('19,39 38,41 32,57'), W(27, 23, 6)]],
  'Zercher squat': [[0, H(30, 7), P('29,13 29,34'), P('29,34 33,46 32,57'), P('29,16 31,27 38,23'), W(39, 25, 6)], [0, H(30, 19), P('28,25 19,43'), P('19,43 40,42 32,57'), P('28,28 30,39 37,35'), W(38, 37, 6)]],
  'Belt squat': [[0, H(31, 6), P('30,12 29,32'), P('29,32 35,45 34,57'), P('30,15 44,19'), M('29,33 29,43'), W(29, 46, 5)], [0, H(29, 14), P('28,20 21,39'), P('21,39 41,41 34,57'), P('28,23 42,27'), M('21,40 21,50'), W(21, 53, 5)]],
  'Trap bar deadlift': [[0, H(30, 8), P('28,15 26,34'), P('26,34 29,46 27,58'), P('29,16 31,36'), M('13,40 49,40'), W(31, 40, 7)], [0, H(39, 17), P('35,22 20,36'), P('20,36 35,44 27,58'), P('34,23 33,46'), M('15,50 51,50'), W(33, 50, 7)]],
  'Dumbbell Romanian deadlift': [[...UPS, P('28,16 31,34'), B(31, 37)]],
  'Single-leg Romanian deadlift': [[0, H(31, 7), P('29,14 28,33'), P('28,33 28,58'), P('28,33 23,57'), P('30,16 32,32'), B(32, 35)]],
  'Reverse lunge': [[0, ...step(44)]],
  'Walking lunge': [[0, ...step(13)]],
  'Single-leg press': [LEGPRESS],
  'Leg press calf raise': [[0, 0, M('44,15 56,33'), 0, 0, P('22,47 47,27 49,22')], [0, 0, M('50,12 62,30'), 0, 0, P('22,47 49,25 55,19')]],
  'Standing calf raise': [[0, H(33, 4), P('32,10 32,29'), P('32,29 33,44 38,51'), W(27, 13, 6)]],
  'Cable pull-through': [[0, M('4,54 30,37'), ...UP, P('28,17 31,36')]],
  'EZ-bar curl': [[...z(3), LO, D('M24,51 L29,44 L34,51 L39,44', 'w')], [...z(3), HI, D('M32,26 L37,19 L42,26 L47,19', 'w')]],
  'Concentration curl': [[...z(5), P('30,22 37,40 41,55'), B(42, 57)]],
  'Spider curl': [[...z(5), P('24,23 20,42 18,56'), B(17, 58)], [...z(5), P('24,23 20,42 10,30'), B(8, 28)]],
  'Cable hammer curl': [[0, M('58,56 32,52'), ...z(3), LO, D('M31,40 V52', 'w')], [0, M('58,56 40,27'), ...z(3), HI, D('M39,15 V27', 'w')]],
  'Reverse wrist curl': [[...z(6), W(46, 41, 4)], [...z(6), W(46, 28, 4)]],
  'Rope pushdown': [[0, M('42,4 41,13'), M('38,26 41,13 44,26'), ...z(3), P('24,21 26,32 39,25')]],
  'Overhead cable extension': [[0, M('5,16 46,1'), 0, 0, 0, P('30,27 35,10 46,1')]],
  'Triceps kickback': [[0, 0, 0, P('42,26 27,23 29,38'), B(29, 41)]],
  'Triceps extension machine': [[...z(6), P('22,22 30,31 36,17'), M('36,11 36,23')], [...z(6), P('22,22 30,31 44,38'), M('44,32 44,44')]],
  'Bench dip': [[0, 0, 0, H(26, 9), P('24,15 26,36'), P('26,36 42,42 54,57'), P('24,16 19,26 17,36')], [0, 0, 0, H(28, 22), P('26,28 28,49'), P('28,49 43,46 54,57'), P('26,29 13,26 17,36')]],
  'Decline sit-up': [[0, 0, P('34,37 17,48'), H(11, 51), 0, P('18,46 29,40')], [0, 0, P('34,37 31,18'), H(31, 11), 0, P('31,21 42,24')]],
  'Lying leg raise': [[0, 0, 0, P('36,55 63,52')], [0, 0, 0, P('36,55 37,26')]],
  'Hanging knee raise': [[0, 0, 0, P('26,38 28,50 26,62')]],
  'Toe touch': [[0, 0, P('36,55 17,54'), H(11, 52), P('18,52 24,33')]],
  'Bicycle crunch': [[0, 0, 0, P('32,55 45,51 57,48'), P('32,55 33,37 46,41')]],
  'Pallof press': [[0, M('4,24 31,25'), ...z(3), P('26,22 25,33 31,25')]],
  'Cable side bend': [[0, M('60,56 42,39'), H(32, 11), D('M32,17 Q32,28 32,39'), 0, P('33,19 41,37'), P('31,19 20,14 28,8')]],
  'Rotary torso machine': [[0, 0, M('24,24 24,38'), M('48,20 48,34'), 0, P('26,30 32,21 46,26')], [0, 0, M('16,20 16,34'), M('40,24 40,38'), 0, P('18,26 32,21 38,30')]],

  'Lat pulldown': [[M('50,58 50,8 26,8 26,28'), M('16,28 36,28'), ...z(4), P('18,28 13,38 26,28 39,38 34,28')]],
  'Seated cable row': [[0, 0, M('41,39 56,44'), 0, 0, 0, P('18,32 29,38 41,39')]],
  'Chest-supported row machine': [[...z(4), M('53,37 63,37'), 0, 0, P('30,28 42,35 55,37')]],
  'Assisted pull-up': [[0, 0, 0, M('22,53 42,53'), M('32,53 32,60'), H(32, 24), P('22,8 24.5,19.5 27,31 37,31 39.5,19.5 42,8'), P('32,28 32,45'), P('26,53 32,45 38,53')],
    [0, 0, 0, M('22,34 42,34'), M('32,34 32,58'), H(32, 3), P('22,8 18,18 27,13 37,13 46,18 42,8'), P('32,8 32,26'), P('26,34 32,26 38,34')]],
  'Chest press machine': [[0, 0, 0, M('32,22 32,34'), M('32,24 52,8'), 0, 0, P('22,28 21,38 32,29')]],
  'Pec deck fly': [[M('25,8 25,30'), M('39,8 39,30'), ...z(3), P('25,12 23,25 32,24 41,25 39,12')]],
  'Assisted dip machine': [[...z(4), M('26,54 38,54'), M('32,54 32,60'), H(32, 20), P('20,30 13,22 24,27 40,27 51,22 44,30'), P('32,25 32,46'), P('27,54 32,46 37,54')]],
  'Shoulder press machine': [[M('12,24 20,24'), M('44,24 52,24'), 0, 0, P('17,24 15,36 24,28 40,28 49,36 47,24')]],
  'Lateral raise machine': [[M('17,32 17,44'), M('47,32 47,44'), 0, 0, P('19,38 24,22 40,22 45,38')]],
  'Rear delt fly machine': [[M('23,18 23,30'), M('41,18 41,30'), 0, 0, P('25,24 39,24')]],
  'Face pull': [[0, 0, M('43,19 54,20'), ...z(3), P('22,23 32,24 43,19')], [0, 0, M('29,17 54,20'), ...z(3), P('22,23 14,20 29,17')]],
  'Leg press': [LEGPRESS],
  'Leg extension': [[0, 0, C(40, 56), 0, 0, P('19,42 34,42 35,57')]],
  'Leg curl': [[0, 0, 0, C(61, 31), 0, P('14,35 48,35 62,37')]],
  'Calf raise machine': [[0, M('30,11 46,11'), 0, H(30, 4), P('30,9 30,33'), P('30,33 31,45 36,53')]],
  'Hack squat': [[0, 0, H(25, 20), P('27,26 33,45'), P('33,45 49,42 40,54')], [0, 0, H(20, 5), P('22,11 28,30'), P('28,30 39,41 40,54')]],
  'Hip abduction machine': [[M('22,40 22,52'), M('42,40 42,52'), 0, 0, 0, KNEES]],
  'Biceps curl machine': [[...z(6), P('19,24 36,36 48,45')]],
  'Triceps pushdown': [[0, M('40,4 39,23'), M('35,25 43,25'), ...z(3), P('24,21 26,32 39,25')], [0, M('40,4 37,42'), M('33,44 41,44'), ...z(3), P('24,21 26,32 37,44')]],
};

// Parts drawn as one group in exercises.js are joined with + here. Skills without a pose are holds: they stay almost still.
const body = (...x) => x.join('');
const CALI = {
  pu: [[0, body(H(29, 22), HANG, P('29,33 29,48'), P('29,48 25,54 28,62'))]],
  chin: [[0, body(H(29, 22), P('24,15 25,24 29,33 33,24 34,15'), P('29,33 29,48'), P('29,48 25,54 28,62'))]],
  mu: { seq: [[M('6,8 52,8'), body(H(29, 16), P('18,8 20,17 23,26 35,26 38,17 40,8'), P('29,26 29,43'), P('26,60 29,43 32,60'))],
    [M('6,20 52,20'), body(H(29, 17), P('18,20 13,31 22,28 36,28 45,31 40,20'), P('29,28 29,46'), P('26,62 29,46 32,62'))], []] },
  dip: [[...z(4), body(H(29, 20), P('13,31 6,22 29,28 52,22 45,31'), P('29,28 29,46'), P('29,46 24,52 29,61'))]],
  hspu: [[0, body(H(29, 45), P('18,58 19,46 24,35 34,35 39,46 40,58'), P('29,35 29,20'), P('27,2 29,20 31,2'))], [0, body(H(29, 53), P('18,58 11,50 24,45 34,45 47,50 40,58'), P('29,45 29,30'), P('27,12 29,30 31,12'))]],
  pis: [[0, body(H(31, 8), P('29,15 28,34'), P('29,18 46,20'), P('28,34 31,46 29,57 35,57'), P('28,34 47,45'))]],
  pup: [[0, body(P('9,55 46,49'), H(54, 46)), P('44,49 35,49 45,57')]],
  ppu: [[0, body(H(9, 29), D('M18,32 L37,31', 'f'), P('37,31 59,30')), P('18,33 23,45 26,57')]],
  deg: [[0, body(H(24, 47), D('M26,38 L27,22', 'f'), P('27,22 28,2')), P('26,38 25,48 26,57')], [0, body(H(14, 46), D('M22,44 L37,42', 'f'), P('37,42 58,39')), P('22,45 13,50 26,57')]],
  press: [[0, 0, P('26,57 26,38 27,22'), P('27,22 28,-1')], [0, 0, P('26,57 26,38 33,23'), P('33,23 46,46')]],
  row: [[0, 0, body(P('9,55 43,26'), H(49, 20)), P('40,28 45,31 38,19')]],
  oap: [[0, body(H(27, 26), P('36,15 35,25 31,34 21,44'), P('31,34 31,49'), P('28,63 31,49 34,63'))], [0, body(H(26, 11), P('36,15 40,25 30,20 20,30'), P('30,20 30,38'), P('26,54 30,38 34,54'))]],
  flr: [[0, body(H(9, 38), P('10,35 10,33'), D('M19,39 L38,39', 'f'), P('38,39 59,39')), P('19,39 25,27 28,13')]],
  stc: { seq: [[0, P('32,8 32,27'), body(H(28, 21), P('32,27 32,45'), P('32,45 32,63'))], [], [0, P('32,8 22,26'), body(H(15, 30), P('22,26 34,41'), P('34,41 36,60'))]] },
  hlr: [[0, 0, 0, P('26,38 27,62')]],
  dfl: [[...z(5), P('17,42 61,40')], [...z(5), P('17,42 38,2')]],
  bsq: [[0, body(H(31, 7), P('29,14 28,34'), P('29,17 47,19'), P('28,34 32,46 29,57 36,57'))], [0, body(H(33, 20), P('29,26 18,45'), P('29,29 48,31'), P('18,45 38,43 29,57 36,57'))]],
  shr: [[0, body(H(35, 7), P('33,14 32,34'), P('32,34 35,46 33,57 39,57'), P('32,34 28,50 18,38'), P('32,17 19,36'))], [0, body(H(37, 20), P('33,25 22,42'), P('22,42 42,42 33,57 39,57'), P('22,42 26,56 10,50'), P('32,28 12,49'))]],
  nor: [[0, 0, 0, body(P('22,56 52,41'), H(58, 37))], [0, 0, 0, body(P('22,56 23,22'), H(24, 15))]],
  scr: [[0, 0, body(H(32, 4), P('32,10 32,29'), P('32,29 33,44 38,51'), P('32,13 53,20'))]],
  pike: [[0, body(P('13,57 17,45 23,34 38,17 54,57'), H(22, 43))], [0, body(P('13,57 5,48 19,44 36,21 54,57'), H(19, 53))]],
  rpu: [[0, 0, 0, body(P('9,55 45,46'), H(52, 43)), P('43,46 35,43 43,49')]],
  epu: [[0, body(P('9,55 46,50'), H(53, 47), P('44,50 35,50 44,57'))]],
  sbd: [[0, body(H(29, 21), P('20,32 10,24 29,30 48,24 38,32'), P('29,30 29,48'), P('29,48 25,55 30,62'))]],
  wwk: { seq: [[0, 0, body(P('22,57 23,41 39,46 54,52'), H(16, 37))], [], [0, 0, body(P('46,57 48,40 50,23 54,3'), H(42, 47))]] },
  scp: [[0, P('19,8 21,28'), P('39,8 37,28'), body(H(29, 22), P('21,30 37,30'), P('29,30 29,46'), P('26,63 29,46 32,63'))]],
  lpu: [[0, body(H(20, 25), P('26,8 28,21 24,33'), P('24,33 24,50'), P('24,50 50,49'))], [0, body(H(18, 9), P('26,8 33,17 24,18'), P('24,18 24,36'), P('24,36 50,35'))]],
  epl: [[0, body(H(29, 32), P('19,26 17,34 23,40 35,40 41,34 39,26'), P('29,40 29,52'), P('27,64 29,52 31,64'))]],
  typ: [[0, body(H(43, 9), P('10,15 28,23 42,23 53,25 54,15'), P('42,23 41,42'), P('37,60 41,42 44,60'))]],
  vup: [[0, body(P('32,55 11,54'), H(5, 52), P('12,52 1,44')), P('32,55 63,51')], [0, body(P('32,55 23,31'), H(21, 24), P('24,33 41,27')), P('32,55 45,25')]],
  wsw: [[0, 0, 0, 0, P('28,38 12,54')]],
  mtc: [[0, 0, 0, 0, P('27,46 18,52 11,56')]],
  dbg: [[0, 0, 0, P('19,54 3,46'), P('36,55 49,48 62,51')]],
  lng: [[0, body(H(16, 8), P('16,14 15,35')), P('15,35 19,46 17,57'), P('15,35 15,46 12,57')]],
  cos: [[0, H(35, 8), P('35,14 35,34'), P('35,34 24,45 14,57'), P('35,34 56,57'), P('35,18 49,24')]],
  sgb: [[0, 0, P('15,55 34,55 46,39'), P('46,39 49,57')]],
  sis: [[0, body(H(31, 7), P('28,57 32,44 30,14')), P('30,17 41,24')]],
  bxj: { seq: [[0, 0, body(H(21, 28), P('18,34 9,46'), P('9,46 22,47 15,58'), P('17,36 6,42'))], [], [0, 0, body(H(46, 15), P('43,21 38,32'), P('38,32 50,33 45,42'), P('42,23 55,24'))]] },
  bur: [[0, body(H(18, 20), P('8,42 9,26 27,26 28,42'), P('18,26 18,42'), P('13,58 18,42 23,58')), P('32,56 54,52'), H(60, 49), P('52,52 45,49 53,57')]],
};
export const moveOf = { gym: n => GYM[n], cali: k => CALI[k], climb: () => null };

/* ---------- the engine: bends a drawing from one pose to the next ---------- */
const TAG = /<(polyline|circle|path) class="(\w)"[^>]*?>/g;
const nums = s => (s.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
function parts(str) {
  return [...String(str).matchAll(TAG)].map(([s, tag, cls]) => {
    const get = a => s.match(new RegExp(`${a}="([^"]*)"`))?.[1] ?? '';
    if (tag === 'polyline') { const n = nums(get('points')); return { tag, cls, v: n.map((x, i) => (i % 2 ? null : [x, n[i + 1]])).filter(Boolean) }; }
    if (tag === 'circle') return { tag, cls, v: [[+get('cx'), +get('cy')]] };
    const d = get('d'), n = nums(d);
    return { tag, cls, d, n, v: [[n[0], n[1]]] };
  });
}
// The whole pose as one flat list of parts; anything not given stays as it is in the picture.
export function poseOf(d, pose) {
  return d.flatMap((s, i) => { const a = parts(s); return pose?.[i] ? parts(pose[i]) : a; });
}
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const same = (a, b) => dist(a, b) < 0.6;
// b swings around a: the length stays right on the way.
function swing(rootA, a, rootB, b, t, root) {
  const x = [a[0] - rootA[0], a[1] - rootA[1]], y = [b[0] - rootB[0], b[1] - rootB[1]];
  const g = Math.atan2(x[1], x[0]);
  let turn = Math.atan2(y[1], y[0]) - g;
  while (turn > Math.PI) turn -= 2 * Math.PI;
  while (turn < -Math.PI) turn += 2 * Math.PI;
  const r = lerp(Math.hypot(...x), Math.hypot(...y), t), k = g + turn * t;
  return [root[0] + r * Math.cos(k), root[1] + r * Math.sin(k)];
}
const side = (p, m, q) => (q[0] - p[0]) * (m[1] - p[1]) - (q[1] - p[1]) * (m[0] - p[0]);
// The elbow or knee between two known points.
function bend(a, b, i, t, p, q) {
  const l1 = lerp(dist(a[i - 1], a[i]), dist(b[i - 1], b[i]), t), l2 = lerp(dist(a[i], a[i + 1]), dist(b[i], b[i + 1]), t);
  const sa = side(a[i - 1], a[i], a[i + 1]), sb = side(b[i - 1], b[i], b[i + 1]);
  if (sa * sb < 0 && Math.min(Math.abs(sa), Math.abs(sb)) > 12) return mix(a[i], b[i], t);
  const s = Math.abs(sa) > Math.abs(sb) ? sa : sb, L = dist(p, q) || 0.01;
  const x = L >= l1 + l2 ? L * l1 / (l1 + l2) : Math.max(-l1, Math.min(l1, (l1 * l1 - l2 * l2 + L * L) / (2 * L)));
  const h = L >= l1 + l2 ? 0 : Math.sqrt(Math.max(0, l1 * l1 - x * x)) * (s < 0 ? -1 : 1);
  const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
  return [p[0] + ux * x - uy * h, p[1] + uy * x + ux * h];
}
// A straight arm in one pose can bend in the other: give both the same number of joints.
function evenOut(a, b) {
  if (a.length === b.length) return [a, b];
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  const more = s.length === 2 && l.length === 3 ? [s[0], mix(s[0], s[1], .5), s[1]]
    : s.length === 4 && l.length === 6 ? [s[0], mix(s[0], s[1], .5), s[1], s[2], mix(s[2], s[3], .5), s[3]] : null;
  if (!more) throw new Error('these poses do not fit together');
  return s === a ? [more, b] : [a, more];
}
export function tween(from, to) {
  const el = from.map((a, i) => {
    const b = to[i], [va, vb] = a.tag === 'polyline' ? evenOut(a.v, b.v) : [a.v, b.v];
    return { ...a, va, vb, n2: b.n, still: va.every((p, j) => same(p, vb[j])) && (!a.n || a.n.every((n, j) => Math.abs(n - b.n[j]) < .1)) };
  });
  const body = el.filter(e => e.cls === 'p' && e.tag === 'polyline');
  const head = el.find(e => e.cls === 'p' && e.tag === 'circle');
  // the upper body: a straight line with the head at one end
  const torso = head && body.find(e => e.va.length === 2 && e.va.some(p => dist(p, head.va[0]) < 10));
  const top = torso ? (dist(torso.va[0], head.va[0]) < dist(torso.va[1], head.va[0]) ? 0 : 1) : 0;
  const near = (p, max, not) => {
    let best = null;
    for (const e of body) if (e !== not) e.va.forEach((q, j) => { const r = dist(p, q); if (r < max && (!best || r < best.r)) best = { r, e, j }; });
    return best;
  };
  for (const e of el) if (!e.still && e !== torso) {
    if (e.cls === 'p' && e.tag === 'polyline') {
      e.sym = e.va.length % 2 === 0 && Math.abs(e.va[0][0] + e.va.at(-1)[0] - e.va[1][0] - e.va.at(-2)[0]) < 5 && e.va.length > 2;
      if (torso) e.joint = e.va.map((p, j) => { const k = [0, 1].find(k => dist(p, torso.va[k]) < (k === top ? 5 : 2.5) && dist(e.vb[j], torso.vb[k]) < (k === top ? 5 : 2.5)); return k ?? -1; });
      if (e.va.length === 2) e.root = [0, 1].find(j => { const h = near(e.va[j], 4.5, e); return h && dist(e.vb[j], h.e.vb[h.j]) < 5; }) ?? (same(e.va[1], e.vb[1]) ? 1 : 0);
    } else if (e.tag !== 'path' || e.cls === 'w') e.hold = e.va.map(p => near(p, e.cls === 'm' && e.tag === 'polyline' ? 7 : 11));
  }
  return t => {
    const now = new Map();
    if (torso) {
      const v = torso.va.map((p, j) => mix(p, torso.vb[j], t));
      if (!torso.still) v[top] = swing(torso.va[1 - top], torso.va[top], torso.vb[1 - top], torso.vb[top], t, v[1 - top]);
      now.set(torso, v);
    }
    for (const e of body) if (e !== torso) {
      const { va: a, vb: b } = e, n = a.length;
      const v = a.map((p, j) => {
        if (e.still || same(p, b[j])) return p;
        const k = e.joint?.[j] ?? -1;
        return k < 0 ? mix(p, b[j], t) : (o => [v0(torso, k)[0] + o[0], v0(torso, k)[1] + o[1]])(mix([p[0] - torso.va[k][0], p[1] - torso.va[k][1]], [b[j][0] - torso.vb[k][0], b[j][1] - torso.vb[k][1]], t));
      });
      if (!e.still) {
        if (n === 2) { const r = e.root, o = 1 - r; if (!same(a[o], b[o]) && (e.joint?.[o] ?? -1) < 0) v[o] = swing(a[r], a[o], b[r], b[o], t, v[r]); }
        else {
          for (const [end, by] of [[0, 1], [n - 1, n - 2]]) if (!same(a[end], b[end]) && same(a[by], b[by])) v[end] = swing(a[by], a[end], b[by], b[end], t, v[by]);
          if (!e.sym) for (let i = 1; i < n - 1; i += 2) if (!same(a[i], b[i]) && (e.joint?.[i] ?? -1) < 0) v[i] = bend(a, b, i, t, v[i - 1], v[i + 1]);
        }
      }
      now.set(e, v);
    }
    function v0(e, k) { return now.get(e)[k]; }
    return el.map(e => {
      if (e.still) return null;
      if (now.has(e)) return { points: now.get(e) };
      if (e.tag === 'path' && e.cls !== 'w') { let i = 0; return { d: e.d.replace(/-?\d+(?:\.\d+)?/g, () => { const k = i++; return lerp(e.n[k], e.n2[k], t).toFixed(2); }) }; }
      const at = e.va.map((p, j) => {
        const h = e.hold?.[j];
        if (same(p, e.vb[j]) && e.tag === 'polyline') return p;
        if (!h) return mix(p, e.vb[j], t);
        const g = now.get(h.e)[h.j], q = h.e.va[h.j], r = h.e.vb[h.j];
        if (e.tag !== 'polyline') return swing(q, p, r, e.vb[j], t, g);
        const o = mix([p[0] - q[0], p[1] - q[1]], [e.vb[j][0] - r[0], e.vb[j][1] - r[1]], t);
        return [g[0] + o[0], g[1] + o[1]];
      });
      return e.tag === 'polyline' ? { points: at } : e.tag === 'circle' ? { c: at[0] } : { shift: at[0], from: e.v[0] };
    });
  };
}
const put = (nodes, frame, home) => frame.forEach((f, i) => {
  const n = nodes[i];
  if (!f || !n) return;
  if (f.points) n.setAttribute('points', f.points.map(p => `${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(' '));
  else if (f.d) n.setAttribute('d', f.d);
  else if (f.c) { n.setAttribute('cx', f.c[0].toFixed(2)); n.setAttribute('cy', f.c[1].toFixed(2)); }
  else n.setAttribute('transform', `translate(${(f.shift[0] - home[i][0]).toFixed(2)} ${(f.shift[1] - home[i][1]).toFixed(2)})`);
});
const ease = t => (t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
// The poses in the order they are shown, starting from the picture itself.
export function plan(d, mv) {
  const rest = poseOf(d);
  if (mv.seq) { const s = mv.seq.map(p => poseOf(d, p)); return { rest, first: s[0], loop: [...s.slice(1), ...s.slice(0, -1).reverse()] }; }
  const to = poseOf(d, mv[0]), fr = mv[1] ? poseOf(d, mv[1]) : rest;
  return { rest, first: to, loop: [fr, to] };
}
const MOVE = 1000, WAIT = 350;
// Plays the exercise until stop() is called, then puts the picture back. calm: change pose without moving, for people who turned motion off.
export function play(svg, d, mv, calm = false) {
  const nodes = [...svg.querySelectorAll('polyline, circle, path')], html = svg.innerHTML;
  svg.classList.add('play');
  let id = 0, on = true;
  if (mv) {
    const { rest, first, loop } = plan(d, mv), home = rest.map(p => p.v[0]);
    svg.classList.add('posed');
    let from = rest, to = first, i = 0, run = tween(from, to), t0 = null;
    const tick = now => {
      if (!on) return;
      if (!svg.isConnected) { on = false; return; }
      if (!svg.getClientRects().length) { t0 = null; setTimeout(() => { if (on) id = requestAnimationFrame(tick); }, 300); return; } // hidden: wait
      t0 ??= now;
      const t = now - t0;
      put(nodes, run(calm ? (t > MOVE ? 1 : 0) : ease(Math.min(1, t / MOVE))), home);
      if (t >= MOVE + WAIT) { from = to; to = loop[i++ % loop.length]; run = tween(from, to); t0 = now; }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
  }
  return () => { if (!on) return; on = false; cancelAnimationFrame(id); svg.classList.remove('play', 'posed'); if (mv) svg.innerHTML = html; };
}
