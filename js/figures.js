/* FMF Program · Exercise pictures (v1.19.0): one drawing per movement, start and finish side by side.
   Every picture is drawn from the numbers below, so there are no image files and no one else's photos.
   A pose is S(hip x, hip y, lean, hands, feet, more) from the side, or F(…) from the front. The floor is y = 91.
   lean: 0 stands tall, 90 is face down with the head to the right, -90 is lying back with the head to the left.
   hands and feet: [x, y] for both, or [near x, near y, far x, far y]. The elbows and knees work themselves out.
   more: e and k flip an elbow or knee ([near, far] or one number), fa turns the feet, q adds gear to that pose only. */
'use strict';

// Wrapped, because S and F are short names other files use.
const { figure, figFor } = (() => {
  const FIG = { arm: 12, leg: 19, torso: 24, top: -18 };
  const S = (x, y, lean, hands, feet, o = {}) => ({ x, y, lean, hands, feet, ...o });
  const F = (x, y, lean, hands, feet, o = {}) => ({ x, y, lean, hands, feet, front: 1, ...o });

  // ---------- Poses used more than once ----------
  const FT = [51, 90, 49, 90],
    FT2 = [46, 90, 54, 90],
    WIDE = [37, 90, 63, 90];
  const stand = (hands, o) => S(50, 52, 0, hands, FT, o);
  const squat = (hands, o) => S(35, 74, 34, hands, FT, o);
  const fstand = (hands, o) => F(50, 52, 0, hands, FT2, o);
  const hinge = (hands, o) => S(37, 57, 78, hands, FT, o);
  const flat = (hands, o) => S(58, 65, -90, hands, [72, 90], o); // on a flat bench
  const floorUp = (hands, feet = [74, 90], o) => S(56, 86, -90, hands, feet, o); // on your back on the floor
  const plankTop = (hands = [70, 90], o) => S(47.5, 72.8, 73, hands, [11, 84], { fa: 80, ...o });
  const plankLow = (hands = [70, 90], o) => S(48, 82, 89, hands, [10, 84], { fa: 80, ...o });
  const fours = (o = {}) =>
    S(40, 71, 78, o.hands || [63, 90], o.feet || [21, 90], { fa: 180, ...o });
  const kneel = (hands, o) => S(50, 71, 0, hands, [31, 90], { fa: 180, ...o });
  const split = (y, hands, o) => S(50, y, 0, hands, [66, 90, 26, 86], { fa: [0, 60], ...o });
  const run = (o = {}) =>
    S(50, 50, 10, [70, 36, 38, 44], [66, 74, 28, 78], { e: [-1, -1], fa: [10, 60], ...o });
  const hang = (o = {}) => F(50, 41, 0, [32, -6, 68, -6], [47, 79, 53, 79], { fa: 90, ...o });
  const pulled = (o = {}) => F(50, 24, 0, [32, -6, 68, -6], [47, 61, 53, 61], { fa: 90, ...o });
  const PULLBAR = ['l 14 -6 86 -6', 'l 14 -6 14 91', 'l 86 -6 86 91'];
  const BENCH = ['bench 20 66 70'];
  const sit = (hands, o) => S(46, 68, 0, hands, [62, 90], o); // seated on a bench
  const SEAT = ['bench 34 60 73'];
  const incl = (hands, o) => S(52, 70, -45, hands, [70, 90], o); // leaning back on an incline bench
  const INCL = ['pad 28 53 53 78', 'l 47 76 47 91'];
  const chestIn = (hands, o) => S(42, 62, 48, hands, [24, 90], { fa: 0, ...o }); // chest down on an incline bench
  const CHESTIN = ['pad 47 70 70 49', 'l 60 60 60 91'];

  const pair = (a, b, gear = [], o = {}) => ({ p: [a, b], gear, ...o });
  const hold = (a, gear = [], o = {}) => ({ p: [a], gear, ...o });
  const steps = (list, gear = [], o = {}) => ({ p: list, gear, lab: ['1', '2', '3', '4'], ...o });

  const RACK = [55, 32],
    BACK = [45, 32],
    UP = [52, 4],
    DOWN = [52, 52];
  const pushUp = pair(plankTop(), plankLow());
  const legRaise = (feet, up) =>
    pair(
      S(50, 41, 0, [52, -6], [51, 79], { fa: 70 }),
      S(48, up || 40, up ? -30 : -14, [52, -6], feet, { fa: 0 }),
      ['dot 52 -6', 'l 52 -6 52 -16'],
    );
  const lunge = (h1, h2, gear) => pair(stand(h1), split(70, h2), gear);
  const carry = (hands, gear) =>
    pair(
      S(50, 52, 2, hands, [62, 89, 38, 88], { fa: [-10, 40] }),
      S(50, 52, 2, hands, [40, 88, 60, 89], { fa: [40, -10] }),
      gear,
      { lab: ['Step', 'Step'] },
    );
  const sprint = pair(
    run({ lean: 14 }),
    run({ lean: 14, hands: [38, 44, 70, 36], feet: [28, 78, 66, 74], fa: [60, 10] }),
    [],
    { lab: ['Stride', 'Stride'] },
  );
  const SIDE = [86, 89, 76, 53],
    sidePlank = (o = {}) => S(51, 81, 78, SIDE, [14, 87], { fa: -30, ...o });
  const tee = (feet, o) => F(50, 52, 0, [18, 31, 82, 31], feet, o); // lying down, seen from above
  const ABOVE = lab => ({ above: 1, lab });

  const FIGS = {
    // ---------- Squats ----------
    'Back Squat': pair(stand(BACK), squat([44, 57]), ['bb']),
    'Front Squat': pair(stand(RACK), S(37, 75, 20, [51, 57], FT), ['bb']),
    'Pause Front Squat': pair(stand(RACK), S(37, 75, 20, [51, 57], FT), ['bb'], {
      lab: ['Top', 'Pause here'],
    }),
    'Explosive Half Squat': pair(
      S(41, 62, 22, [46, 42], FT),
      S(50, 48, 0, [45, 28], [51, 86, 49, 86], { fa: 40 }),
      ['bb'],
      { lab: ['Half way down', 'Drive up fast'] },
    ),
    'Box Squat': pair(stand(BACK), squat([44, 57]), ['bb', 'box 18 78 24']),
    'Front Squat and Goblet Squat': pair(stand([58, 34]), S(37, 75, 16, [53, 58], FT), ['dbv']),
    'Double-Dumbbell Squat': pair(stand([54, 31]), S(37, 75, 18, [50, 56], FT), ['db']),
    'Air Squat': pair(stand([54, 52]), squat([74, 54])),
    'Overhead Squat': pair(stand(UP), S(36, 74, 20, [47, 27], FT), ['bb']),
    'Leg Press': pair(
      S(46, 74, -55, [48, 82], [73, 47], { fa: -45 }),
      S(46, 74, -55, [48, 82], [64, 57], { fa: -45 }),
      ['pad 19 66 43 83', 'l 32 78 32 91', 'sled'],
    ),
    'Hack Squat': pair(
      S(47, 53, -22, [44, 38], [62, 87], { fa: -10 }),
      S(38, 73, -22, [36, 58], [62, 87], { fa: -10 }),
      ['l 24 20 53 91', 'pad 57 91 66 86'],
    ),
    'Split Squat': pair(split(55, [51, 55]), split(70, [51, 70]), ['db']),
    'Rear-Foot-Elevated Split Squat': pair(
      S(52, 56, 4, [54, 56], [62, 90, 22, 70], { fa: [0, 170] }),
      S(46, 72, 8, [50, 72], [62, 90, 22, 70], { fa: [0, 170] }),
      ['db', 'bench 8 28 74'],
    ),
    'Walking Lunge': lunge(DOWN, [51, 70]),
    'In-Place Lunge': lunge(DOWN, [51, 70]),
    'Reverse Lunge': lunge(DOWN, [51, 70]),
    'Rear Lunge': lunge(DOWN, [51, 70]),
    'Barbell Walking Lunge': lunge(BACK, [45, 50], ['bb']),
    'Overhead Lunge Hold': hold(split(62, [51, 14])),
    'Jumping Lunge': pair(
      split(70, [58, 68, 42, 68]),
      S(50, 42, 0, [62, 40, 38, 40], [60, 76, 40, 76], { fa: 50 }),
      [],
      { lab: ['Lunge', 'Jump and switch'] },
    ),
    'Lateral Squat': pair(
      F(50, 57, 0, [47, 42, 53, 42], [28, 90, 72, 90]),
      F(36, 73, 0, [38, 58, 46, 58], [28, 90, 74, 90]),
    ),
    'Step-Up': pair(
      S(44, 53, 6, [48, 55], [60, 70, 42, 90]),
      S(62, 32, 0, [64, 34], [62, 70, 60, 70]),
      ['db', 'box 52 72 26'],
    ),
    'Leg Extension': pair(
      S(40, 66, -10, [42, 72], [60, 84]),
      S(40, 66, -10, [42, 72], [77, 64], { fa: -60 }),
      ['pad 24 40 32 70', 'bench 30 56 72'],
    ),
    'Hamstring Curl': pair(
      S(46, 64, 90, [66, 78], [8, 64], { fa: 90 }),
      S(46, 64, 90, [66, 78], [28, 44], { fa: 180 }),
      ['bench 30 82 71'],
    ),
    'Nordic Hamstring Curl': pair(
      kneel([54, 50]),
      S(57.6, 79, 55, [86, 88], [23, 90], { fa: 180 }),
      [],
    ),

    // ---------- Deadlifts and hinges ----------
    'Hex Bar Deadlift': pair(S(39, 73, 38, [53, 78], FT), stand([51, 52]), ['bb']),
    'Conventional Deadlift': pair(S(36, 67, 58, [57, 79], FT), stand([54, 52]), ['bb']),
    'Floor Hinge Lift': pair(S(37, 59, 86, [58, 80], FT), stand([54, 52]), ['bb'], {
      lab: ['Hips high', 'Finish'],
    }),
    'Kettlebell and Dumbbell RDL': pair(stand([54, 52]), hinge([58, 74]), ['db']),
    'Barbell RDL': pair(stand([54, 52]), hinge([58, 74]), ['bb']),
    'Deficit RDL': pair(
      S(50, 44, 0, [54, 44], [51, 82, 49, 82]),
      S(37, 49, 82, [58, 72], [51, 82, 49, 82]),
      ['bb', 'box 38 84 24'],
    ),
    'Good Morning': pair(stand(BACK), hinge([57, 50]), ['bb']),
    'Standing Hip Hinge Hold': hold(S(37, 56, 80, [84, 46], FT)),
    'Back Extension': pair(
      S(46, 84, 90, [62, 84], [10, 87], { fa: 150 }),
      S(46, 84, 64, [60, 70], [10, 87], { fa: 150 }),
    ),
    'Bench Reverse Hyper': pair(
      S(46, 56, 90, [74, 66], [38, 90], { fa: 40, k: 1 }),
      S(46, 56, 90, [74, 66], [9, 55], { fa: 180 }),
      ['bench 44 80 62'],
    ),
    'Glute Bridge': pair(floorUp([52, 89], [74, 90]), S(54, 73, -118, [46, 89], [74, 90])),
    'Hip Airplane': pair(
      F(50, 54, 78, [70, 40, 88, 40], [50, 90, 20, 44]),
      F(50, 54, 78, [74, 72, 74, 26], [50, 90, 18, 34]),
      [],
      { lab: ['Hips closed', 'Hips open'] },
    ),
    'Pyramid Hinge': pair(
      S(48, 55, 0, [50, 55], [62, 90, 34, 90]),
      S(46, 56, 100, [68, 82], [62, 90, 34, 90]),
    ),

    // ---------- Presses ----------
    'Bench Press': pair(flat([35, 41]), flat([38, 58]), ['bb', ...BENCH]),
    'Close-Grip Bench Press': pair(flat([35, 41]), flat([42, 58]), ['bb', ...BENCH]),
    'Dumbbell Bench Press': pair(flat([35, 41]), flat([38, 59]), ['db', ...BENCH]),
    'JM Press': pair(flat([35, 41]), flat([28, 54], { e: -1 }), ['bb', ...BENCH]),
    'Incline Bench Press': pair(incl([38, 30]), incl([43, 49]), ['bb', ...INCL]),
    'Incline Dumbbell Press': pair(incl([38, 30]), incl([43, 49]), ['db', ...INCL]),
    'Dumbbell Fly': pair(
      F(50, 52, 0, [44, 36, 56, 36], FT2),
      F(50, 52, 0, [20, 32, 80, 32], FT2),
      ['db', 'slab 34 12 32 46'],
      ABOVE(['Over your chest', 'Open wide']),
    ),
    'Overhead Press': pair(stand(RACK), stand(UP), ['bb']),
    'Push Press': steps([stand(RACK), S(46, 57, 0, [52, 37], FT), stand(UP)], ['bb'], {
      lab: ['Start', 'Dip', 'Drive up'],
    }),
    'Press and Push Press': pair(stand(RACK), stand(UP), ['kb']),
    'Arnold Press': pair(sit([54, 46]), sit([48, 21]), ['db', ...SEAT], {
      lab: ['Palms to you', 'Turn and press'],
    }),
    'Seated Dumbbell Shoulder Press': pair(sit([51, 42]), sit([48, 21]), [
      'db',
      ...SEAT,
      'pad 38 46 38 70',
    ]),
    'Dumbbell Lateral Raise': pair(fstand([40, 52, 60, 52]), fstand([19, 32, 81, 32]), ['db']),
    'Upright Row': pair(fstand([44, 52, 56, 52]), fstand([43, 36, 57, 36]), ['fbar']),
    Shrug: pair(fstand([40, 52, 60, 52]), F(50, 52, 0, [39, 47, 61, 47], FT2, { shrug: 5 }), [
      'db',
    ]),
    'Push-Up': pushUp,
    'Weighted Push-Up': pushUp,
    'Hand-Release Push-Up': pair(S(47, 86, 90, [68, 82], [10, 87], { fa: 80 }), plankTop(), [], {
      lab: ['Lift your hands', 'Push up'],
    }),
    'Clapping Push-Up': pair(plankLow(), S(48, 68, 68, [80, 74], [14, 84], { fa: 80 }), [], {
      lab: ['Start', 'Push off and clap'],
    }),
    'Push-Up on Handles': pushUp,
    'Deficit Push-Up': pushUp,
    'Incline Push-Up': pair(
      S(40, 65, 55, [70, 70], [14, 88], { fa: 60 }),
      S(44, 71, 62, [70, 70], [14, 88], { fa: 60 }),
      ['box 60 72 26'],
    ),
    Dip: pair(
      F(50, 38, 0, [36, 36, 64, 36], [47, 75.8, 53, 75.8], { fa: 90 }),
      F(50, 53, 0, [36, 36, 64, 36], [47, 87, 53, 87], { fa: 90 }),
      ['l 36 37 36 91', 'l 64 37 64 91'],
    ),
    'Weighted Dip': pair(
      F(50, 38, 0, [36, 36, 64, 36], [47, 75.8, 53, 75.8], { fa: 90 }),
      F(50, 53, 0, [36, 36, 64, 36], [47, 87, 53, 87], { fa: 90 }),
      ['l 36 37 36 91', 'l 64 37 64 91', 'belt'],
    ),
    'Bench Dip': pair(
      S(47, 65, -4, [40, 65], [80, 88], { fa: -50 }),
      S(48, 80, -4, [40, 65], [80, 88], { fa: -50 }),
      ['bench 18 42 68'],
    ),
    'Scotty Bob': pair(plankLow([70, 86]), plankTop([56, 72, 70, 86]), ['db'], {
      lab: ['Push-up', 'Row each side'],
    }),
    'Man Makers': steps([plankLow([70, 86]), plankTop([56, 72, 70, 86]), stand(UP)], ['db'], {
      lab: ['Push-up', 'Row', 'Press'],
    }),
    Burpee: steps([squat([60, 88]), plankLow(), S(50, 42, 0, [51, 18], [50, 79], { fa: 60 })], [], {
      lab: ['Hands down', 'Chest down', 'Jump'],
    }),

    // ---------- Olympic lifts and throws ----------
    'Power Clean': steps(
      [
        S(36, 67, 58, [57, 79], FT),
        S(50, 49, -6, [55, 42], [51, 87], { fa: 40, e: -1 }),
        S(45, 58, 4, [53, 38], FT),
      ],
      ['bb'],
      { lab: ['Start', 'Pull', 'Catch'] },
    ),
    'Hang Power Clean': steps(
      [
        S(38, 56, 55, [58, 66], FT),
        S(50, 49, -6, [55, 42], [51, 87], { fa: 40 }),
        S(45, 58, 4, [53, 38], FT),
      ],
      ['bb'],
      { lab: ['Start', 'Pull', 'Catch'] },
    ),
    Thruster: pair(S(37, 75, 20, [51, 57], FT), stand(UP), ['bb'], {
      lab: ['Squat', 'Stand and press'],
    }),
    'Snatch to Overhead Squat': steps(
      [S(36, 67, 58, [57, 79], FT), stand(UP), S(36, 74, 20, [47, 27], FT)],
      ['bb'],
      { lab: ['Start', 'Overhead', 'Squat'] },
    ),
    'Clean & Squat (Dumbbell or Kettlebell)': steps(
      [hinge([57, 72]), stand([54, 32]), S(37, 75, 18, [50, 56], FT)],
      ['db'],
      { lab: ['Hang', 'Clean', 'Squat'] },
    ),
    'Clean-Lunge-Press (Dumbbell or Kettlebell)': steps(
      [stand([54, 32]), split(70, [54, 50]), stand(UP)],
      ['db'],
      { lab: ['Clean', 'Lunge', 'Press'] },
    ),
    'Clean, Press & Walkout': steps([hinge([57, 72]), stand(UP), plankTop()], [], {
      lab: ['Clean', 'Press', 'Walk out'],
    }),
    'Dumbbell Complex': steps([hinge([57, 72]), stand([54, 32]), stand(UP)], ['db'], {
      lab: ['Hinge', 'Clean', 'Press'],
    }),
    'Ball Slam': pair(stand([53, 5]), hinge([62, 74]), ['ball', 'arrow']),
    'Ball Throw': pair(
      S(40, 72, 26, [56, 54], FT),
      S(50, 47, 0, [54, 5], [51, 86], { fa: 30 }),
      ['ball'],
      { lab: ['Load', 'Throw'] },
    ),
    'Wall Ball': pair(S(37, 75, 16, [54, 56], FT), stand([60, 7]), ['ball', 'l 88 -14 88 91']),
    'Medicine Ball Get-Up': pair(floorUp([40, 74]), stand([58, 38]), ['ball']),

    // ---------- Jumps ----------
    'Broad Jump': pair(
      S(34, 70, 44, [30, 62], [44, 90]),
      S(52, 46, 22, [80, 30], [72, 72], { fa: -10 }),
      [],
      { lab: ['Load', 'Jump forward'] },
    ),
    'Box Jump': pair(
      S(26, 70, 40, [22, 62], [38, 90]),
      S(62, 50, 24, [80, 42], [73, 68]),
      ['box 60 70 30'],
      { lab: ['Load', 'Land soft'] },
    ),
    'Seated Box Jump': pair(
      S(24, 72, 24, [26, 66], [40, 90]),
      S(62, 50, 24, [80, 42], [73, 68]),
      ['box 60 70 30', 'bench 8 32 77'],
      { lab: ['Seated', 'Land soft'] },
    ),
    'Squat Jump': pair(squat([38, 72]), S(50, 42, 0, [51, 18], [50, 79], { fa: 60 }), [], {
      lab: ['Squat', 'Jump'],
    }),
    'The Leg Blaster': steps(
      [
        squat([74, 54]),
        split(70, [51, 70]),
        S(50, 42, 0, [62, 40, 38, 40], [60, 76, 40, 76], { fa: 50 }),
        S(50, 42, 0, [51, 18], [50, 79], { fa: 60 }),
      ],
      [],
      { lab: ['Squats', 'Lunges', 'Jump lunges', 'Squat jumps'] },
    ),
    'Pogo Hops': pair(
      S(49, 54, 0, [54, 54], FT),
      S(50, 45, 0, [54, 45], [50, 83], { fa: 60 }),
      [],
      { lab: ['Bounce', 'Off your ankles'] },
    ),

    // ---------- Kettlebell and sandbag ----------
    'Kettlebell Swing': pair(hinge([42, 73]), stand([73, 33]), ['kb1'], {
      lab: ['Hike back', 'Snap your hips'],
    }),
    'Kettlebell Clean': pair(hinge([44, 73]), stand([55, 34]), ['kb1']),
    'Kettlebell Snatch': pair(hinge([44, 73]), stand([51, 4]), ['kb1']),
    'Turkish Get-Up': steps(
      [
        floorUp([34, 62, 20, 88], [74, 90, 93, 88]),
        S(56, 86, -48, [38, 46, 24, 88], [74, 90, 93, 88]),
        S(50, 69, 0, [50, 21, 40, 66], [66, 90, 31, 90], { fa: [0, 180] }),
        stand([50, 4, 46, 52]),
      ],
      ['kb1'],
      { lab: ['Lie', 'Sit up', 'Kneel', 'Stand'] },
    ),
    Halo: pair(fstand([46, 32, 54, 32]), fstand([64, 15, 68, 18]), ['kbtop'], {
      lab: ['At your chest', 'Circle your head'],
    }),
    'Around the World': pair(fstand([44, 50, 56, 50]), fstand([40, 46, 66, 50]), ['kbR'], {
      lab: ['In front', 'Around you'],
    }),
    'Double-Kettlebell Row': pair(S(37, 57, 74, [59, 74], FT), S(37, 57, 74, [47, 58], FT), ['kb']),
    'The Single-Bell Complex': steps(
      [S(37, 57, 74, [47, 58], FT), stand([73, 33]), S(37, 75, 16, [53, 58], FT), plankTop()],
      ['kb1'],
      { lab: ['Row, clean', 'Swing', 'Squat, curl', 'Push-ups'] },
    ),
    'Sandbag Get-Up': steps(
      [
        floorUp([36, 76]),
        S(50, 69, 6, [54, 46], [66, 90, 31, 90], { fa: [0, 180] }),
        stand([55, 28]),
      ],
      ['bag'],
      { lab: ['Lie', 'Kneel', 'Stand'] },
    ),
    'Sandbag Snatch': pair(S(35, 72, 60, [58, 82], FT), stand([52, 6]), ['bag']),
    'Sandbag Clean': pair(S(35, 72, 60, [58, 82], FT), stand([58, 33]), ['bag']),
    'Cross Clean': pair(S(35, 72, 60, [58, 82], FT), stand([54, 22]), ['bag'], {
      lab: ['Start', 'To one shoulder'],
    }),
    'Clean and Press': steps(
      [S(35, 72, 60, [58, 82], FT), stand([58, 33]), stand([53, 4])],
      ['bag'],
      { lab: ['Start', 'Clean', 'Press'] },
    ),
    'Clean and Squat': steps(
      [S(35, 72, 60, [58, 82], FT), stand([58, 33]), S(37, 75, 18, [54, 58], FT)],
      ['bag'],
      { lab: ['Start', 'Clean', 'Squat'] },
    ),
    'Keg Lift': pair(S(35, 74, 50, [60, 72], FT), stand([60, 42]), ['bag']),
    'Squat Thrust': pair(S(37, 75, 18, [54, 58], FT), stand([53, 4]), ['bag']),
    'Bear-Hug Carry': carry([62, 38], ['bag']),
    'Sandbag Over-the-Top': steps(
      [S(35, 72, 60, [58, 82], FT), stand([53, 4]), S(35, 72, 60, [58, 82], FT)],
      ['bag'],
      { lab: ['One side', 'Overhead', 'Other side'] },
    ),

    // ---------- Pull-ups and rows ----------
    'Strict Pull-Up': pair(hang(), pulled(), PULLBAR),
    'Vested Pull-Up': pair(hang(), pulled(), PULLBAR),
    'Chin-Up': pair(
      hang({ hands: [43, -6, 57, -6] }),
      pulled({ hands: [43, -6, 57, -6] }),
      PULLBAR,
      { lab: ['Palms to you', 'Finish'] },
    ),
    'Weighted Chin-Up': pair(
      hang({ hands: [43, -6, 57, -6] }),
      pulled({ hands: [43, -6, 57, -6] }),
      [...PULLBAR, 'belt'],
      { lab: ['Palms to you', 'Finish'] },
    ),
    'Mixed-Grip Pull-Up': pair(
      hang({ hands: [39, -6, 61, -6] }),
      pulled({ hands: [39, -6, 61, -6] }),
      PULLBAR,
      { lab: ['One palm each way', 'Finish'] },
    ),
    'Inverted Row': pair(
      S(48, 72, -68, [26, 40], [86, 88], { fa: -60 }),
      S(48, 62, -62, [26, 40], [86, 86], { fa: -60 }),
      ['dot 26 40', 'l 26 40 26 91'],
    ),
    'Lat Pulldown': pair(
      F(50, 70, 0, [32, 26, 68, 26], [40, 90, 60, 90]),
      F(50, 70, 0, [32, 40, 68, 40], [40, 90, 60, 90]),
      ['fbar', 'cable 50 -14', 'bench 34 66 75'],
    ),
    'Triangle Bar Pulldown': pair(sit([53, 20]), S(46, 68, -10, [51, 43], [62, 90]), [
      'cable 56 -14',
      ...SEAT,
    ]),
    'Straight-Arm Pulldown': pair(
      S(38, 54, 24, [68, 18], [44, 90]),
      S(40, 53, 10, [54, 48], [44, 90]),
      ['post 86', 'cable 86 -8'],
    ),
    'Lat Sweep': pair(S(38, 54, 24, [68, 18], [44, 90]), S(40, 53, 10, [54, 48], [44, 90]), [
      'post 86',
      'cable 86 -8',
    ]),
    'Triangle Bar Row': pair(
      S(30, 74, 8, [57, 56], [66, 80], { fa: -70 }),
      S(30, 74, -4, [38, 60], [66, 80], { fa: -70 }),
      ['post 88', 'cable 88 58', 'bench 18 44 79'],
    ),
    'Seated Cable Row': pair(
      S(30, 74, 8, [57, 56], [66, 80], { fa: -70 }),
      S(30, 74, -4, [38, 60], [66, 80], { fa: -70 }),
      ['post 88', 'cable 88 58', 'bench 18 44 79'],
    ),
    'Incline Dumbbell Row': pair(chestIn([62, 68]), chestIn([50, 58]), ['db', ...CHESTIN]),
    'Bent-Over Dumbbell Row': pair(hinge([59, 74]), hinge([46, 58]), ['db']),
    'Birddog Dumbbell Row': pair(
      S(38, 62, 88, [60, 84, 68, 72], [22, 72, 2, 56], { fa: 180 }),
      S(38, 62, 88, [50, 64, 68, 72], [22, 72, 2, 56], { fa: 180 }),
      ['db1', 'bench 14 80 74'],
    ),
    'Chest-Supported Rear Delt Fly': pair(
      chestIn([62, 68]),
      chestIn([54, 26, 66, 28]),
      ['db', ...CHESTIN],
      { lab: ['Start', 'Out to the sides'] },
    ),
    'Incline Cable Lat Sweep': pair(
      S(38, 62, 48, [78, 54], [20, 90]),
      S(38, 62, 48, [42, 60], [20, 90]),
      ['pad 43 70 66 49', 'l 56 60 56 91', 'post 94', 'cable 94 78'],
    ),
    'Banded Face Pull': pair(S(40, 52, -2, [63, 28], [42, 90]), S(40, 52, -4, [48, 21], [42, 90]), [
      'post 88',
      'band 88 24',
    ]),
    'Face Pull': pair(S(40, 52, -2, [63, 28], [42, 90]), S(40, 52, -4, [48, 21], [42, 90]), [
      'post 88',
      'cable 88 24',
    ]),
    'Band Pull-Apart': pair(fstand([44, 33, 56, 33]), fstand([19, 30, 81, 30]), ['fband']),
    'Dumbbell Pullover': pair(flat([34, 41]), flat([13, 56]), ['dbv', ...BENCH]),

    // ---------- Arms ----------
    'Barbell or EZ-Bar Curl': pair(stand([54, 52]), stand([59, 32]), ['ez']),
    'Hammer Curl': pair(stand([53, 52]), stand([59, 32]), ['dbv2']),
    'Smith Machine Curl': pair(stand([54, 52]), stand([57, 34]), ['bb', 'l 57 -10 57 91']),
    'Cable Curl': pair(S(42, 52, 0, [50, 51], [44, 90]), S(42, 52, 0, [52, 32], [44, 90]), [
      'post 86',
      'cable 86 86',
    ]),
    'Behind-the-Head Cable Curl': pair(
      S(54, 52, 0, [35, 14], [56, 90], { e: 1 }),
      S(54, 52, 0, [49, 17], [56, 90], { e: 1 }),
      ['post 14', 'cable 14 -6'],
    ),
    'Seated Dumbbell Curl': pair(sit([48, 68]), sit([55, 48]), ['db', ...SEAT]),
    'Incline Dumbbell Curl': pair(incl([34, 77]), incl([46, 60]), ['db', ...INCL]),
    'Preacher Curl': pair(S(36, 66, 14, [60, 58], [50, 90]), S(36, 66, 14, [52, 38], [50, 90]), [
      'ez',
      'pad 47 48 62 64',
      'l 55 58 55 91',
      'bench 24 44 71',
    ]),
    'EZ-Bar Skull Crusher': pair(flat([35, 41]), flat([22, 54]), ['ez', ...BENCH]),
    'Kettlebell Skull Crusher': pair(flat([35, 41]), flat([22, 54]), ['kb1', ...BENCH]),
    'Overhead Cable Extension': pair(
      S(44, 54, 18, [38, 22], [54, 90, 34, 88], { e: -1 }),
      S(44, 54, 18, [68, 14], [54, 90, 34, 88]),
      ['post 12', 'cable 12 10'],
    ),
    'Rope Pushdown': pair(S(44, 53, 6, [57, 36], [46, 90]), S(44, 53, 6, [51, 53], [46, 90]), [
      'post 78',
      'cable 66 -10',
      'l 66 -10 78 -10',
    ]),
    'Bar Pushdown': pair(S(44, 53, 6, [57, 36], [46, 90]), S(44, 53, 6, [51, 53], [46, 90]), [
      'post 78',
      'cable 66 -10',
      'l 66 -10 78 -10',
    ]),
    'Single-Arm Cable Extension': pair(
      S(44, 53, 6, [57, 36, 46, 53], [46, 90]),
      S(44, 53, 6, [51, 53, 46, 53], [46, 90]),
      ['post 78', 'cable 66 -10', 'l 66 -10 78 -10'],
    ),
    'Cross-Cable Extension': pair(
      fstand([56, 26, 44, 26]),
      fstand([30, 48, 70, 48]),
      ['cross', 'l 6 -10 6 91', 'l 94 -10 94 91'],
      { lab: ['Hands cross', 'Down and out'] },
    ),

    // ---------- Trunk ----------
    'Ab Rollout': pair(
      S(46, 71, 34, [66, 84], [27, 90], { fa: 180 }),
      S(51, 77, 80, [93, 85], [19, 90], { fa: 180 }),
      ['wheel'],
    ),
    'Hanging Leg Raise': legRaise([80, 46]),
    'Hanging Knee Raise with Twist': legRaise([66, 52]),
    'Reverse Sit-Up': pair(
      floorUp([54, 89], [76, 90]),
      S(54, 82, -78, [54, 89], [62, 54], { fa: -30 }),
    ),
    'Ankles to Bar': legRaise([53, -2], 34),
    'Toes to Bar': legRaise([53, -2], 34),
    'Knee Raise': legRaise([66, 52]),
    'Straight-Leg Raise': legRaise([86, 38]),
    'Kneeling Rope Cable Crunch': pair(
      S(44, 71, 12, [54, 40], [25, 90], { fa: 180 }),
      S(40, 74, 72, [68, 72], [25, 90], { fa: 180 }),
      ['post 90', 'cable 78 -10', 'l 78 -10 90 -10'],
    ),
    'Incline Garhammer Raise': pair(
      S(56, 74, -52, [27, 48], [76, 72], { fa: -30 }),
      S(52, 66, -62, [27, 48], [62, 42], { fa: -30 }),
      ['pad 26 57 58 82', 'l 44 74 44 91'],
    ),
    'Sit-Up': pair(floorUp([26, 84], [76, 90]), S(56, 86, 8, [58, 58], [76, 90])),
    'Flutter Kicks': pair(
      floorUp([54, 89], [93, 74, 94, 84], { fa: -60 }),
      floorUp([54, 89], [94, 84, 93, 74], { fa: -60 }),
      [],
      { lab: ['Switch', 'Switch'] },
    ),
    'Russian Twist': pair(S(48, 84, -28, [52, 68], [72, 80]), S(48, 84, -28, [36, 80], [72, 80]), [
      'plate',
    ]),
    Plank: hold(S(47, 78, 80, [82, 89], [10, 85], { fa: 80, e: -1 })),
    'Elevated Front Bridge': hold(S(50, 74, 98, [84, 89], [13, 68], { fa: 80 }), ['bench 2 22 74']),
    'Side Plank': hold(sidePlank()),
    'Side Plank with Leg Raise': pair(sidePlank(), sidePlank({ feet: [14, 87, 16, 62] })),
    'Side Plank Sandwich': steps([sidePlank(), plankLow(), sidePlank()], [], {
      lab: ['Hold a side', '5 push-ups', 'Other side'],
    }),
    'Side Plank Inner-Thigh Hold': hold(
      S(51, 74, 97, [87, 89, 77, 54], [36, 87, 14, 68], { fa: [150, -30] }),
      ['bench 2 24 75'],
    ),
    'Copenhagen Adductor': hold(S(51, 74, 97, [87, 89, 77, 54], [15, 81, 14, 68], { fa: -30 }), [
      'bench 2 24 73',
    ]),
    'Plank Kettlebell Saw': pair(plankTop([58, 84, 70, 90]), plankTop([82, 84, 70, 90]), ['kb1']),
    'Hollow Hold': hold(S(54, 86, -76, [8, 72], [90, 74], { fa: -50 })),
    'Dead Bug': pair(
      floorUp([33, 63], [76, 66], { k: 1, fa: -20 }),
      floorUp([12, 78, 33, 63], [76, 66, 93, 82], { fa: -20 }),
    ),
    Birddog: pair(fours(), fours({ hands: [63, 90, 86, 62], feet: [3, 68, 21, 90] })),
    'Birddog to Gecko': pair(
      fours({ hands: [63, 90, 86, 62], feet: [3, 68, 21, 90] }),
      fours({ hands: [63, 90], feet: [40, 72, 21, 90] }),
      [],
      { lab: ['Reach', 'Knee to elbow'] },
    ),
    'Kneeling Plate Arc': steps(
      [
        F(50, 71, 0, [32, 66, 38, 66], [44, 90, 56, 90], { kn: 1 }),
        F(50, 71, 0, [46, 24, 54, 24], [44, 90, 56, 90], { kn: 1 }),
        F(50, 71, 0, [62, 66, 68, 66], [44, 90, 56, 90], { kn: 1 }),
      ],
      ['plate'],
      { lab: ['One hip', 'Overhead', 'Other hip'] },
    ),
    'Kneeling Triangle': steps(
      [
        F(50, 71, 0, [46, 24, 54, 24], [44, 90, 56, 90], { kn: 1 }),
        F(50, 71, -14, [26, 32, 32, 28], [44, 90, 56, 90], { kn: 1 }),
        F(50, 71, 14, [68, 28, 74, 32], [44, 90, 56, 90], { kn: 1 }),
      ],
      ['plate'],
      { lab: ['Overhead', 'Left', 'Right'] },
    ),
    'Standing Cable Chop': pair(
      F(50, 54, 0, [68, 22, 74, 26], WIDE),
      F(48, 56, 0, [28, 56, 34, 60], WIDE),
      ['post 94', 'cable 94 -8'],
    ),
    Woodchopper: pair(F(50, 54, 0, [68, 22, 74, 26], WIDE), F(48, 56, 0, [28, 56, 34, 60], WIDE), [
      'ball',
    ]),
    'Torso Circles': pair(
      F(50, 53, -14, [40, 40, 46, 40], WIDE),
      F(50, 53, 14, [54, 40, 60, 40], WIDE),
      ['plate'],
    ),
    'Bar Seesaw': pair(
      F(50, 53, -16, [26, 34, 58, 24], WIDE),
      F(50, 53, 16, [42, 24, 74, 34], WIDE),
      ['fbar'],
    ),
    'Band Rotation': pair(
      F(50, 53, 0, [68, 33, 72, 33], WIDE),
      F(50, 53, 0, [28, 33, 32, 33], WIDE),
      ['post 94', 'band 94 33'],
    ),
    'Windshield Wiper': pair(
      hang({ feet: [16, 34, 20, 40], bend: 1 }),
      hang({ feet: [80, 40, 84, 34], bend: 1 }),
      PULLBAR,
      { lab: ['One side', 'Other side'] },
    ),
    'Arm Haulers': pair(
      S(46, 86, 88, [92, 84], [10, 87], { fa: 170 }),
      S(46, 86, 82, [48, 80], [10, 87], { fa: 170 }),
    ),

    // ---------- Carries ----------
    'Farmer Carry': carry([51, 52, 49, 52], ['kb']),
    'Suitcase Carry': carry([51, 52, 56, 46], ['kb1']),
    'Overhead Carry': carry([51, 4, 49, 4], ['kb']),
    'Crosswalk Carry': carry([51, 4, 49, 52], ['kb']),
    'Towel Kettlebell Carry': carry([51, 50, 49, 50], ['kb']),

    // ---------- Running ----------
    'Acceleration Sprints': sprint,
    Strides: pair(
      run({ lean: 6 }),
      run({ lean: 6, hands: [38, 44, 70, 36], feet: [28, 78, 66, 74], fa: [60, 10] }),
      [],
      { lab: ['Smooth', 'And tall'] },
    ),
    'Standing Start Sprint': pair(
      S(42, 58, 34, [66, 58, 42, 58], [58, 90, 28, 88], { fa: [0, 40] }),
      run({ lean: 24 }),
      [],
      { lab: ['Ready', 'Go'] },
    ),
    'Prone Start Sprint': pair(
      S(46, 87, 90, [68, 88], [9, 88], { fa: 170 }),
      run({ lean: 28 }),
      [],
      { lab: ['Face down', 'Up and go'] },
    ),
    '300m Shuttle': pair(
      run({ lean: 14 }),
      S(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { fa: [0, 40] }),
      ['cone 76'],
      { lab: ['Run', 'Touch and turn'] },
    ),
    'Suicide Sprint': pair(
      run({ lean: 14 }),
      S(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { fa: [0, 40] }),
      ['cone 76'],
      { lab: ['Run', 'Touch and turn'] },
    ),
    '20-Yard Shuttle': pair(
      run({ lean: 14 }),
      S(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { fa: [0, 40] }),
      ['cone 76'],
      { lab: ['Run', 'Touch and turn'] },
    ),
    '40-Foot Shuttle': pair(
      run({ lean: 14 }),
      S(40, 72, 44, [66, 82, 42, 66], [62, 90, 28, 88], { fa: [0, 40] }),
      ['cone 76'],
      { lab: ['Run', 'Touch and turn'] },
    ),
    'A-Skips': pair(
      S(50, 50, 0, [62, 34, 42, 50], [52, 86, 60, 64], { fa: [40, 0] }),
      S(50, 50, 0, [42, 50, 62, 34], [60, 64, 52, 86], { fa: [0, 40] }),
      [],
      { lab: ['Knee up', 'Switch'] },
    ),
    'High Knees': pair(
      S(50, 50, 0, [62, 34, 42, 50], [52, 86, 60, 64], { fa: [40, 0] }),
      S(50, 50, 0, [42, 50, 62, 34], [60, 64, 52, 86], { fa: [0, 40] }),
      [],
      { lab: ['Knee up', 'Switch'] },
    ),
    'Butt Kicks': pair(
      S(50, 50, 4, [62, 36, 42, 50], [51, 87, 34, 62], { fa: [30, 200] }),
      S(50, 50, 4, [42, 50, 62, 36], [34, 62, 51, 87], { fa: [200, 30] }),
      [],
      { lab: ['Heel up', 'Switch'] },
    ),
    'Leg Swings': pair(
      S(50, 52, 0, [70, 36, 46, 50], [78, 76, 50, 90], { fa: [-30, 0] }),
      S(50, 52, 4, [70, 36, 46, 50], [24, 78, 50, 90], { fa: [50, 0] }),
      ['l 71 36 71 91'],
      { lab: ['Forward', 'Back'] },
    ),
    'Foot March': pair(
      S(50, 52, 0, [54, 52], [52, 90, 58, 72]),
      S(50, 52, 0, [54, 52], [58, 72, 52, 90]),
      [],
      { lab: ['March', 'Switch'] },
    ),

    // ---------- Mobility on the floor ----------
    'Cat-Camel': pair(fours({ arch: 8 }), fours({ arch: -7 }), [], {
      lab: ['Round up', 'Belly down'],
    }),
    'Shoulder Blade Circles': pair(fours({ arch: 4 }), fours({ arch: -3 }), [], {
      lab: ['Blades apart', 'Blades together'],
    }),
    'Kneeling T-Spine Rotation with Shoulder Opener': pair(
      fours({ hands: [66, 61, 63, 90], hem: [62, 80] }),
      fours({ hands: [66, 61, 63, 90], hem: [58, 46] }),
      [],
      { lab: ['Elbow down', 'Elbow up'] },
    ),
    'Thread the Needle': pair(
      S(40, 71, 98, [86, 86, 82, 90], [21, 90], { fa: 180 }),
      fours({ hands: [64, 42, 63, 90] }),
      [],
      { lab: ['Reach under', 'Reach up'] },
    ),
    'Wrist Rocks': pair(fours(), S(46, 70, 74, [63, 90], [27, 90], { fa: 180 }), [], {
      lab: ['Back', 'Forward'],
    }),
    'Rock-Back': pair(fours(), S(28, 76, 85, [66, 90], [21, 90], { fa: 180 }), [], {
      lab: ['Start', 'Rock back'],
    }),
    'Kneeling Hip Circle': pair(fours(), fours({ feet: [14, 58, 21, 90] }), [], {
      lab: ['Start', 'Circle the knee'],
    }),
    "Child's Pose with Side Reach": hold(S(25, 79, 100, [74, 89], [21, 90], { fa: 180 })),
    'Puppy Pose': hold(S(40, 71, 112, [87, 89], [21, 90], { fa: 180 })),
    'Push-Up to Down Dog': pair(plankTop(), S(42, 50, 128, [78, 90], [16, 86], { fa: 60 }), [], {
      lab: ['Push-up', 'Hips up'],
    }),
    'Downward Dog': hold(S(42, 50, 128, [78, 90], [16, 86], { fa: 60 })),
    'Pedal Down Dog': pair(
      S(42, 50, 128, [78, 90], [16, 86, 18, 82], { fa: [60, 75] }),
      S(42, 50, 128, [78, 90], [18, 82, 16, 86], { fa: [75, 60] }),
      [],
      { lab: ['One heel down', 'Switch'] },
    ),
    'Three-Legged Dog': hold(S(42, 50, 128, [78, 90], [8, 32, 16, 86], { fa: [220, 60] })),
    'Down Dog to Bear Crawl': pair(
      S(42, 50, 128, [78, 90], [16, 86], { fa: 60 }),
      S(36, 68, 78, [66, 90, 56, 90], [24, 87, 18, 87], { fa: 60 }),
      [],
      { lab: ['Down dog', 'Crawl'] },
    ),
    Cobra: hold(S(44, 86, 48, [62, 90], [7, 88], { fa: 180 })),
    Sphinx: hold(S(44, 86, 62, [78, 89], [7, 88], { fa: 180 })),
    'Swan Lift': pair(
      S(46, 86, 90, [64, 88], [9, 88], { fa: 180 }),
      S(46, 86, 66, [60, 80], [9, 88], { fa: 180 }),
    ),
    'Prone T Raise': pair(
      S(46, 86, 90, [70, 89], [9, 88], { fa: 180 }),
      S(46, 86, 82, [73, 60], [9, 88], { fa: 180 }),
      [],
      { lab: ['Face down', 'Lift your arms'] },
    ),
    'Low Lunge Hip Flexor Stretch': hold(
      S(48, 71, -4, [50, 72], [70, 90, 22, 90], { fa: [0, 180] }),
    ),
    'Low Lunge with Rotation': pair(
      S(42, 74, 60, [62, 90], [66, 90, 8, 88], { fa: [0, 60] }),
      S(42, 74, 60, [64, 38, 62, 90], [66, 90, 8, 88], { fa: [0, 60] }),
      [],
      { lab: ['Hand down', 'Reach up'] },
    ),
    'Lizard Lunge': hold(S(40, 76, 74, [66, 90], [66, 90, 5, 88], { fa: [0, 60] })),
    'Half Split': hold(S(36, 71, 54, [66, 84], [73, 86, 18, 90], { fa: [-70, 180] })),
    'Couch Stretch': hold(S(40, 71, 0, [44, 70], [60, 90, 24, 58], { fa: [0, 250] }), [
      'l 18 30 18 91',
    ]),
    'Pigeon Stretch': hold(S(42, 84, 10, [58, 88], [58, 89, 5, 88], { fa: [0, 180] })),
    'Frog Stretch': hold(F(50, 78, 0, [38, 88, 62, 88], [20, 89, 80, 89])),
    'Figure-4 Stretch': hold(
      S(46, 86, -90, [54, 72], [55, 66, 72, 66], { fa: [-60, -30], k: [-1, 1] }),
    ),
    'Supine Twist': pair(
      tee([46, 90, 54, 90]),
      tee([80, 72, 82, 78], { knees: [64, 57, 68, 63] }),
      [],
      ABOVE(['On your back', 'Knee across']),
    ),
    'Lying Windshield Wiper': pair(
      tee([26, 78, 32, 82], { knees: [32, 60, 38, 64] }),
      tee([68, 82, 74, 78], { knees: [62, 64, 68, 60] }),
      [],
      ABOVE(['Knees left', 'Knees right']),
    ),
    'Hamstring Floss': pair(
      floorUp([62, 72], [72, 62, 93, 88], { fa: [-40, -70] }),
      floorUp([64, 68], [62, 49, 93, 88], { fa: [-90, -70] }),
    ),
    'Single-Leg Circle': pair(
      floorUp([52, 89], [70, 50, 93, 88], { fa: -80 }),
      floorUp([52, 89], [48, 50, 93, 88], { fa: -80 }),
      [],
      { lab: ['Circle out', 'And around'] },
    ),
    'Happy Baby': hold(S(54, 86, -86, [58, 64], [62, 54], { fa: 180, k: 1 })),
    'Rolling Bridge': pair(floorUp([52, 89], [74, 90]), S(54, 73, -118, [46, 89], [74, 90]), [], {
      lab: ['Start', 'Roll up slowly'],
    }),
    'Reverse Tabletop': hold(S(52, 68, -84, [28, 89], [72, 90])),
    'Seated Shoulder Extension': hold(S(54, 86, -22, [26, 88], [78, 90])),
    'Seated Twist': hold(S(46, 86, 0, [62, 72, 34, 86], [66, 90, 83, 88], { fa: [0, -70] })),
    'Pilates Saw': pair(
      S(40, 86, 0, [56, 66], [78, 88], { fa: -80 }),
      S(40, 86, 42, [76, 78], [78, 88], { fa: -80 }),
    ),
    'Instep Stretch': hold(S(38, 79, -14, [28, 88], [35, 90], { fa: 180 })),
    'Half Saddle': hold(S(42, 79, -30, [20, 86], [39, 90, 79, 90], { fa: [180, -70] })),
    Camel: pair(kneel([50, 71]), S(54, 71, -40, [35, 74], [35, 90], { fa: 180 })),
    'Toe Squat': hold(S(38, 77, 0, [52, 80], [35, 86], { fa: 80 })),
    'Side Kick': pair(
      S(50, 86, -90, [30, 88], [88, 88, 88, 76]),
      S(50, 86, -90, [30, 88], [80, 64, 88, 88]),
      [],
      { lab: ['Leg up', 'Kick forward'] },
    ),
    'Adductor Rock to Hip Walkout': pair(
      fours(),
      S(28, 76, 85, [66, 90], [21, 90], { fa: 180 }),
      [],
      { lab: ['One leg out wide', 'Rock back'] },
    ),
    '90/90 Shin Box': pair(
      F(50, 80, 0, [36, 88, 64, 88], [40, 89, 78, 89], { knees: [28, 84, 66, 80] }),
      F(50, 80, 0, [36, 88, 64, 88], [22, 89, 60, 89], { knees: [34, 80, 72, 84] }),
      [],
      { lab: ['Knees left', 'Knees right'] },
    ),

    // ---------- Mobility standing ----------
    'Deep Squat Hold': hold(S(37, 79, 18, [54, 64], FT)),
    'Squat to Stand': pair(S(38, 56, 118, [54, 86], FT), S(36, 78, 24, [54, 82], FT)),
    'Squat with Reach': pair(S(37, 79, 18, [56, 78], FT), S(37, 79, 18, [48, 33, 56, 78], FT), [], {
      lab: ['Squat', 'Reach up'],
    }),
    'Squat Knee Drop': pair(
      F(50, 77, 0, [46, 62, 54, 62], [34, 90, 66, 90]),
      F(50, 77, 0, [46, 62, 54, 62], [34, 90, 66, 90], { drop: 1 }),
      [],
      { lab: ['Deep squat', 'One knee in'] },
    ),
    'Toe and Ankle Rock': pair(
      S(37, 79, 18, [54, 64], FT),
      S(41, 74, 18, [58, 58], [51, 84], { fa: 55 }),
      [],
      { lab: ['Flat feet', 'Onto your toes'] },
    ),
    'Ankle Rock': pair(
      S(44, 71, 4, [52, 70], [62, 90, 25, 90], { fa: [0, 180] }),
      S(53, 71, 8, [60, 70], [62, 90, 34, 90], { fa: [0, 180] }),
      [],
      { lab: ['Start', 'Knee past toes'] },
    ),
    'PVC Shoulder Series': steps(
      [stand(UP), fstand([62, 14, 68, 18]), S(36, 74, 20, [47, 27], FT)],
      ['dot'],
      { lab: ['Press', 'Halo', 'Squat'] },
    ),
    'Shoulder Pass-Through': steps(
      [S(50, 52, 0, [70, 40], FT), stand(UP), S(50, 52, 0, [29, 40], FT, { e: 1 })],
      ['dot'],
      { lab: ['Front', 'Overhead', 'Behind'] },
    ),
    'Wall Roll-Down': pair(S(50, 52, 0, [52, 52], [53, 90]), S(48, 53, 104, [70, 80], [53, 90]), [
      'l 43 -4 43 91',
    ]),
    'Bench T-Spine Extension': hold(S(30, 73, 82, [66, 48], [13, 90], { fa: 180, e: 1 }), [
      'bench 54 84 66',
    ]),
    'Wall Arm Circle': pair(S(50, 52, 0, [71, 40], FT), S(50, 52, 0, [44, 5], FT), [
      'l 78 -10 78 91',
    ]),
    'Banded Wall Slide': pair(S(50, 52, 0, [64, 18], FT), S(50, 52, 0, [62, 6], FT), [
      'l 67 -10 67 91',
    ]),
    'Wall Down Dog': hold(S(36, 56, 82, [82, 50], [40, 90]), ['l 85 -10 85 91']),
    'Standing Windmill': pair(
      F(50, 53, 0, [28, 26, 72, 26], WIDE),
      F(50, 55, 62, [68, 82, 72, 22], WIDE),
    ),
    'Gate Reach': pair(
      F(50, 71, 0, [36, 60, 64, 60], [44, 90, 82, 90]),
      F(50, 71, 34, [58, 24, 78, 70], [44, 90, 82, 90]),
    ),
    'Calf Stretch': hold(S(42, 57, 22, [72, 32], [58, 90, 20, 88]), ['l 75 -10 75 91']),
    'Shoulder Circle': pair(stand([54, 52]), stand([51, 4]), [], {
      lab: ['Start', 'Big slow circle'],
    }),
    'Floor Chest Opener': hold(S(46, 85, 90, [92, 88, 58, 88], [9, 88, 24, 74], { fa: 180 })),
    Scorpion: pair(
      tee([46, 90, 54, 90]),
      tee([46, 90, 30, 78], { knees: [46, 71, 46, 68] }),
      [],
      ABOVE(['Face down', 'Foot across']),
    ),
    'Prone Arm Cross': hold(F(50, 52, 0, [72, 24, 28, 28], [46, 90, 54, 90], { in: 1 }), [], {
      above: 1,
    }),
    'Cow-Face Arms': hold(F(50, 52, 0, [47, 36, 52, 33], [46, 90, 54, 90])),
    Mermaid: hold(F(50, 80, 22, [66, 28, 76, 86], [34, 89, 20, 89], { knees: [32, 82, 38, 88] })),
    'Stacked Shins': hold(
      F(50, 80, 0, [36, 78, 64, 78], [64, 88, 36, 86], { knees: [30, 85, 70, 85] }),
    ),
    'Eagle Arms': hold(fstand([54, 18, 46, 18], { in: 1 })),
    'Wide-Leg Fold with Clasp': hold(S(46, 55, 120, [58, 44], [52, 90, 40, 90], { e: 1 })),
  };
  // Same movement, another name.
  const FIG_AS = {
    'Clean-Lunge-Press': 'Clean-Lunge-Press (Dumbbell or Kettlebell)',
    'The Clean-Lunge-Press': 'Clean-Lunge-Press (Dumbbell or Kettlebell)',
    'The Clean & Squat': 'Clean & Squat (Dumbbell or Kettlebell)',
    'Sandbag Clean and Variations': 'Sandbag Clean',
    'A-Skip': 'A-Skips',
    'Vested Step-Up': 'Step-Up',
    'Standing Hip Hinge': 'Standing Hip Hinge Hold',
    'Pick Up and Carry': 'Bear-Hug Carry',
    'Chest-Focused Dip': 'Dip',
    'Triceps-Focused Dip': 'Dip',
  };
  // These go down first, so the second pose is the bottom, not the finish.
  const LOWER = new Set([
    'Back Squat',
    'Front Squat',
    'Box Squat',
    'Front Squat and Goblet Squat',
    'Double-Dumbbell Squat',
    'Air Squat',
    'Overhead Squat',
    'Leg Press',
    'Hack Squat',
    'Split Squat',
    'Rear-Foot-Elevated Split Squat',
    'Walking Lunge',
    'In-Place Lunge',
    'Reverse Lunge',
    'Rear Lunge',
    'Barbell Walking Lunge',
    'Lateral Squat',
    'Nordic Hamstring Curl',
    'Kettlebell and Dumbbell RDL',
    'Barbell RDL',
    'Deficit Push-Up',
    'Deficit RDL',
    'Good Morning',
    'Pyramid Hinge',
    'Bench Press',
    'Close-Grip Bench Press',
    'Dumbbell Bench Press',
    'JM Press',
    'Incline Bench Press',
    'Incline Dumbbell Press',
    'Push-Up',
    'Weighted Push-Up',
    'Push-Up on Handles',
    'Incline Push-Up',
    'Dip',
    'Chest-Focused Dip',
    'Triceps-Focused Dip',
    'Weighted Dip',
    'Bench Dip',
    'EZ-Bar Skull Crusher',
    'Kettlebell Skull Crusher',
    'Dumbbell Pullover',
    'Dumbbell Fly',
  ]);
  const figFor = title => {
    const t = own(FIG_AS, title) ? FIG_AS[title] : title;
    return own(FIGS, t) ? FIGS[t] : null;
  };

  // ---------- Drawing ----------
  const fx = v => Math.round(v * 10) / 10;
  // The joint between a and b for two bones of length n. s picks the side it bends to.
  function joint(a, b, n, s) {
    let dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.hypot(dx, dy) || 0.01;
    if (d > 2 * n) {
      b = [a[0] + (dx / d) * 2 * n, a[1] + (dy / d) * 2 * n];
      dx = b[0] - a[0];
      dy = b[1] - a[1];
      d = 2 * n;
    }
    const h = Math.sqrt(Math.max(0, n * n - (d * d) / 4));
    return [[(a[0] + b[0]) / 2 + (s * h * dy) / d, (a[1] + b[1]) / 2 - (s * h * dx) / d], b];
  }
  const two = v => (Array.isArray(v) ? v : [v, v]);
  const line = (pts, c) =>
    `<polyline class="${c}" points="${pts.map(p => p.map(fx).join(',')).join(' ')}"/>`;

  function body(p) {
    const rad = (p.lean * Math.PI) / 180,
      ux = Math.sin(rad),
      uy = -Math.cos(rad);
    const hip = [p.x, p.y],
      sh = [p.x + ux * FIG.torso, p.y + uy * FIG.torso - (p.shrug || 0)];
    const h = p.hands.length > 2 ? p.hands : [...p.hands, ...p.hands],
      f = p.feet.length > 2 ? p.feet : [...p.feet, ...p.feet];
    const fa = two(p.fa === undefined ? 0 : p.fa),
      out = { hands: [], sh, hip };
    const limb = (from, to, n, s, i, front, inward) => {
      let [j, end] = joint(from, to, n, s);
      if (front) {
        // from the front, a joint points away from the middle
        const [j2] = joint(from, to, n, -s),
          side = i ? 1 : -1,
          better = (j2[0] - j[0]) * side > 0.5 || (Math.abs(j2[0] - j[0]) <= 0.5 && j2[1] > j[1]);
        if (better !== !!inward) j = j2;
      }
      return [from, j, end];
    };
    let s = '';
    const arms = [],
      legs = [];
    for (const i of [0, 1]) {
      const side = i ? 1 : -1,
        w = p.front ? 1 : 0;
      const shp = [sh[0] + w * side * 8 * Math.cos(rad), sh[1] + w * side * 8 * Math.sin(rad)];
      const hpp = [hip[0] + w * side * 4 * Math.cos(rad), hip[1] + w * side * 4 * Math.sin(rad)];
      const es = p.e === undefined ? -1 : two(p.e)[i],
        ks = p.k === undefined ? 1 : two(p.k)[i];
      let a = limb(shp, [h[i * 2], h[i * 2 + 1]], FIG.arm, es, i, p.front, p.in);
      if (p.hem && !i) a = [shp, p.hem, [sh[0] + ux * 9, sh[1] + uy * 9]]; // hand behind the head
      a[1][1] = Math.min(a[1][1], 89);
      arms.push(a);
      out.hands.push(a[2]);
      let l = p.knees
        ? [hpp, [p.knees[i * 2], p.knees[i * 2 + 1]], [f[i * 2], f[i * 2 + 1]]]
        : limb(hpp, [f[i * 2], f[i * 2 + 1]], FIG.leg, ks, i, p.front, p.bend || (p.drop && i));
      if (p.kn) l = [hpp, [hpp[0] + side * 2, 90]];
      l[1][1] = Math.min(l[1][1], 89); // nothing goes through the floor
      if (!p.kn) {
        const t = p.front ? (fa[i] === 90 ? 90 : i ? 20 : 160) : fa[i],
          q = (t * Math.PI) / 180,
          e = l[2];
        l.push([
          e[0] + Math.cos(q) * (p.front ? 5 : 7),
          e[1] + Math.sin(q) * (p.front ? 5 : 7) * (p.front && fa[i] !== 90 ? 0 : 1),
        ]);
      }
      legs.push(l);
    }
    const mid = [
      (hip[0] + sh[0]) / 2 - uy * (p.arch || 0) * -1,
      (hip[1] + sh[1]) / 2 + ux * (p.arch || 0) * -1,
    ];
    const head = [sh[0] + ux * 10, sh[1] + uy * 10];
    const c = p.front ? 'fg-n' : 'fg-f';
    s += line(legs[1], c) + line(arms[1], c);
    s += line(legs[0], 'fg-n');
    s += p.front
      ? `<polygon class="fg-t" points="${[
          [-8, sh],
          [8, sh],
          [4, hip],
          [-4, hip],
        ]
          .map(([w, o]) => fx(o[0] + w * Math.cos(rad)) + ',' + fx(o[1] + w * Math.sin(rad)))
          .join(' ')}"/>`
      : p.arch
        ? `<path class="fg-b" d="M${hip.map(fx)} Q${mid.map((v, i) => fx(v * 2 - (hip[i] + sh[i]) / 2))} ${sh.map(fx)}"/>`
        : line([hip, sh], 'fg-b');
    s += `<circle class="fg-h" cx="${fx(head[0])}" cy="${fx(head[1])}" r="6"/>`;
    s += line(arms[0], 'fg-o') + line(arms[0], 'fg-n');
    out.top = Math.min(head[1] - 8, ...[...arms, ...legs].flat().map(q => q[1] - 5), hip[1] - 6);
    out.feet = legs.map(l => l[2]);
    return [s, out];
  }
  const DB = (x, y, v) =>
    v
      ? `<path class="fg-q" d="M${fx(x)} ${fx(y - 5)}V${fx(y + 5)}"/><path class="fg-w" d="M${fx(x - 3.5)} ${fx(y - 6)}h7M${fx(x - 3.5)} ${fx(y + 6)}h7"/>`
      : `<path class="fg-q" d="M${fx(x - 5)} ${fx(y)}H${fx(x + 5)}"/><path class="fg-w" d="M${fx(x - 6)} ${fx(y - 3.5)}v7M${fx(x + 6)} ${fx(y - 3.5)}v7"/>`;
  const KB = (x, y) =>
    `<path class="fg-q" d="M${fx(x - 3)} ${fx(y + 4)}Q${fx(x)} ${fx(y - 5)} ${fx(x + 3)} ${fx(y + 4)}"/><circle class="fg-g" cx="${fx(x)}" cy="${fx(y + 8)}" r="5"/>`;
  // Gear: [behind the body, in front of it].
  function gear(list, b) {
    const [n, f] = b.hands,
      m = [(n[0] + f[0]) / 2, (n[1] + f[1]) / 2];
    let back = '',
      front = '';
    const wire = (x, y, c, a = m) => `<path class="${c}" d="M${x} ${y}L${fx(a[0])} ${fx(a[1])}"/>`;
    for (const g of list) {
      const [k, ...a] = g.trim().split(/\s+/),
        v = a.map(Number);
      if (k === 'l') back += `<path class="fg-p" d="M${v[0]} ${v[1]}L${v[2]} ${v[3]}"/>`;
      else if (k === 'pad') back += `<path class="fg-pad" d="M${v[0]} ${v[1]}L${v[2]} ${v[3]}"/>`;
      else if (k === 'bench')
        back += `<path class="fg-pad" d="M${v[0]} ${v[2]}H${v[1]}"/><path class="fg-p" d="M${v[0] + 4} ${v[2]}V91M${v[1] - 4} ${v[2]}V91"/>`;
      else if (k === 'sled') {
        const e = b.feet[0],
          dx = e[0] - b.hip[0],
          dy = e[1] - b.hip[1],
          d = Math.hypot(dx, dy),
          px = e[0] + (dx / d) * 7,
          py = e[1] + (dy / d) * 7;
        back += `<path class="fg-pad" d="M${fx(px + (dy / d) * 12)} ${fx(py - (dx / d) * 12)}L${fx(px - (dy / d) * 12)} ${fx(py + (dx / d) * 12)}"/>`;
      } else if (k === 'box')
        back += `<rect class="fg-box" x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${91 - v[1]}" rx="1"/>`;
      else if (k === 'slab')
        back += `<rect class="fg-box" x="${v[0]}" y="${v[1]}" width="${v[2]}" height="${v[3]}" rx="4"/>`; // a bench seen from above
      else if (k === 'post') back += `<path class="fg-p" d="M${v[0]} -14V91"/>`;
      else if (k === 'cable')
        back +=
          wire(v[0], v[1], 'fg-c') + `<circle class="fg-g" cx="${v[0]}" cy="${v[1]}" r="2.5"/>`;
      else if (k === 'band') back += wire(v[0], v[1], 'fg-e');
      else if (k === 'cross') back += wire(94, -6, 'fg-c', n) + wire(6, -6, 'fg-c', f);
      else if (k === 'cone') front += `<path class="fg-g" d="M${v[0]} 78l6 13h-12z"/>`;
      else if (k === 'dot')
        front += v.length
          ? `<circle class="fg-g" cx="${v[0]}" cy="${v[1]}" r="3"/>`
          : `<circle class="fg-g" cx="${fx(m[0])}" cy="${fx(m[1])}" r="3"/>`;
      else if (k === 'bb')
        front += `<circle class="fg-r" cx="${fx(n[0])}" cy="${fx(n[1])}" r="9.5"/><circle class="fg-g" cx="${fx(n[0])}" cy="${fx(n[1])}" r="2.5"/>`;
      else if (k === 'ez')
        front += `<circle class="fg-r" cx="${fx(n[0])}" cy="${fx(n[1])}" r="6"/><circle class="fg-g" cx="${fx(n[0])}" cy="${fx(n[1])}" r="2"/>`;
      else if (k === 'fbar')
        front += `<path class="fg-q" d="M${fx(n[0] - 10)} ${fx(n[1] + ((n[1] - f[1]) / (f[0] - n[0])) * 10)}L${fx(f[0] + 10)} ${fx(f[1] - ((n[1] - f[1]) / (f[0] - n[0])) * 10)}"/>`;
      else if (k === 'fband')
        front += `<path class="fg-e" d="M${fx(n[0])} ${fx(n[1])}L${fx(f[0])} ${fx(f[1])}"/>`;
      else if (k === 'db') {
        front += DB(...n);
        if (f[0] !== n[0] || f[1] !== n[1]) front += DB(...f);
      } else if (k === 'db1') front += DB(...n);
      else if (k === 'dbv' || k === 'dbv2') front += DB(m[0], m[1] + (k === 'dbv' ? 3 : 0), 1);
      else if (k === 'kb') {
        front += KB(...n);
        if (Math.hypot(f[0] - n[0], f[1] - n[1]) > 4) back += KB(...f);
      } else if (k === 'kb1') front += n[1] < b.sh[1] - 8 ? KB(n[0], n[1] - 13) : KB(...n);
      else if (k === 'kbR') front += KB(...f);
      else if (k === 'kbtop') front += KB(m[0], m[1] - 6);
      else if (k === 'ball')
        front += `<circle class="fg-g" cx="${fx(m[0] + 3)}" cy="${fx(m[1])}" r="7"/>`;
      else if (k === 'plate')
        front += `<circle class="fg-r" cx="${fx(m[0])}" cy="${fx(m[1])}" r="7"/><circle class="fg-g" cx="${fx(m[0])}" cy="${fx(m[1])}" r="2"/>`;
      else if (k === 'wheel')
        front += `<circle class="fg-r" cx="${fx(n[0])}" cy="${fx(n[1])}" r="5.5"/>`;
      else if (k === 'bag')
        front += `<rect class="fg-g" x="${fx(m[0] - 10)}" y="${fx(m[1] - 6)}" width="20" height="12" rx="5"/>`;
      else if (k === 'belt')
        front += `<path class="fg-c" d="M${fx(b.hip[0])} ${fx(b.hip[1] + 2)}v12"/><circle class="fg-r" cx="${fx(b.hip[0])}" cy="${fx(b.hip[1] + 21)}" r="7"/>`;
    }
    return [back, front];
  }
  // The whole picture. alt is for screen readers. '' when we have no drawing.
  function figure(title) {
    const g = figFor(title);
    if (!g) return '';
    const n = g.p.length,
      grid = n === 4,
      cols = grid ? 2 : n,
      rows = grid ? 2 : 1;
    const w = cols * 112,
      lab =
        g.lab || (n === 1 ? ['Hold'] : LOWER.has(title) ? ['Top', 'Bottom'] : ['Start', 'Finish']);
    const fs = n === 1 ? 7.8 : grid ? 9.2 : fx(Math.min(12, (14 * w) / 330));
    const drawn = g.p.map(p => {
      const [me, j] = body(p),
        [back, front] = gear(p.q || g.gear, j);
      return [
        back + me + front,
        j.top - (/^(bb|kb|ball|bag|dbv|db)/.test(g.gear[0] || '') ? 6 : 0),
      ];
    });
    // Crop the empty space above the tallest pose, but leave a tall frame, post or cable whole.
    const tall = g.gear.some(q => /^(post|cable|cross|l \S+ -)/.test(q)),
      top = tall ? FIG.top : Math.max(FIG.top, Math.floor(Math.min(...drawn.map(d => d[1])) - 2));
    const rowH = 111 - top;
    const art = drawn
      .map(([pic], i) => {
        return `<g transform="translate(${(i % cols) * 112 + 6} ${Math.floor(i / cols) * rowH})">${g.above ? '' : '<path class="fg-floor" d="M-2 92.5H102"/>'}${pic}<text x="50" y="${93 + fs + 2}" font-size="${fs}" text-anchor="middle">${esc(lab[i] || '')}</text></g>`;
      })
      .join('');
    return `<figure class="fig${n === 1 ? ' one' : ''}"><svg viewBox="0 ${top} ${w} ${rows * rowH}" role="img" aria-label="${esc(`Drawing of ${title}: ${lab.slice(0, n).join(', then ').toLowerCase()}`)}">${art}</svg></figure>`;
  }
  return { figure, figFor };
})();
