/*
 * PadelPlay scenario data.
 *
 * Court coordinates are in metres, viewed from above:
 *   x: 0 (left wall) -> 10 (right wall), from YOUR perspective
 *   y: 0 (opponents' back glass) -> 20 (your back glass); net at y = 10
 *   Service lines at y = 3.05 and y = 16.95
 *
 * Zones (used by "aim" and "move" steps) split each half into a 3x3 grid:
 *   rows  (opponents' half): back (0-3.05), mid (3.05-7), net (7-10)
 *   rows  (your half):       net (10-13),   mid (13-16.95), back (16.95-20)
 *   cols: L (0-3.33), M (3.33-6.67), R (6.67-10)
 *   e.g. "back-L" = deep, on the left as you look at it.
 *
 * Step types:
 *   choice - pick an option; each option has rating best | ok | bad
 *   aim    - tap where the ball should land (opponents' half)
 *   move   - tap where you (or `who`) should move (your half)
 *
 * `scene` on a step updates positions before the step is shown.
 * `after` on a step updates positions once it has been answered.
 */
(function () {
  const P = {
    youNet: [7.5, 12.8],
    partnerNet: [2.5, 12.8],
    youBack: [7.5, 18.5],
    partnerBack: [2.5, 18.5],
    oppLNet: [2.5, 7.2],
    oppRNet: [7.5, 7.2],
    oppLBack: [2.5, 1.6],
    oppRBack: [7.5, 1.6],
  };

  const LEVELS = [
    { id: 1, name: 'Fundamentals', blurb: 'Serving, using the glass, staying together as a pair, and safe shot choices.' },
    { id: 2, name: 'Tactics', blurb: 'Bandeja, chiquita, moving with the ball, and punishing out-of-position opponents.' },
    { id: 3, name: 'Advanced', blurb: 'Víbora, bajada, the switch, the contra-pared and playing from outside the court.' },
  ];

  const SCENARIOS = [
    // ---------------------------------------------------------------- LEVEL 1
    {
      id: 'lob-over-you',
      level: 1,
      rally: { players: { you: [7.3, 14.6], partner: [2.6, 14.6] }, shots: [{ path: [[7.3, 14.6], [2.7, 3.3, 'b'], [2.5, 1.8]], h: 'mid', players: { you: [7.5, 13.0], partner: [2.5, 13.0] } }] },
      title: 'Lobbed at the net',
      setup: 'You and your partner are at the net. The opponent on the {left} sends a high, deep lob over your head. It will land near the back of your side.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: [2.5, 1.8], opp2: [7.5, 2.2] },
        ball: { pos: [7.0, 13.6], h: 'high', trail: [[2.5, 1.8], [7.0, 13.6]], predict: [[7.0, 13.6], [7.6, 18.4], [7.8, 20]], bounces: [[7.6, 18.4]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'The ball is going over your head. What do you do?',
          options: [
            { text: 'Jump back and smash it', rating: 'bad', feedback: 'The lob is deep and well over you. An overhead hit while running backwards rarely works and usually gives the opponents an easy ball.' },
            { text: 'Turn, run back and let it come off the back glass', rating: 'best', feedback: 'Correct. Turn side-on, run back and let the glass do the work. The ball slows down off the glass, which gives you time to play a good shot.' },
            { text: 'Run back and hit it before it reaches the glass', rating: 'ok', feedback: 'Possible, but the ball is fast and close to the glass. Waiting for the rebound gives you much more time.' },
          ],
        },
        {
          type: 'choice', label: 'Which shot?',
          scene: {
            players: { you: [7.9, 18.2], partner: [2.6, 17.4], opp1: P.oppLNet, opp2: P.oppRNet },
            ball: { pos: [7.6, 18.9], h: 'mid', trail: [[7.6, 18.4], [7.8, 20], [7.6, 18.9]], bounces: [[7.6, 18.4]] },
          },
          context: 'The ball has bounced and come off the back glass. Seeing you in trouble, both opponents have moved up to the net.',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A defensive lob over the opponents', rating: 'best', feedback: 'Yes. With both opponents at the net, a good lob pushes them back and gives you the chance to take the net.' },
            { text: 'A soft, low ball at their feet (chiquita)', rating: 'ok', feedback: 'An option, but from deep behind the service line it is hard to keep it low enough. A lob is safer here.' },
            { text: 'A hard, flat drive at the net player', rating: 'bad', feedback: 'From the back of the court a hard drive just gives the net players an easy volley to put away.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'You play the lob. Tap where it should land.',
          best: ['back-L', 'back-M', 'back-R'], ok: [],
          feedback: {
            best: 'Great lob: deep and close to their back glass. Now the opponents have to turn and run back.',
            bad: 'Too short. A lob that lands in front of their service line can be smashed. Aim deep, behind the service line.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          scene: { players: { opp1: [2.6, 2.4], opp2: [7.4, 2.0] } },
          context: 'Your lob goes over them and the opponents are running back.',
          prompt: 'Tap where you should go now.',
          best: ['net-R'], ok: ['net-M', 'mid-R'],
          after: { players: { partner: P.partnerNet } },
          feedback: {
            best: 'Exactly. A good lob is your chance to take the net. Move up with your partner to the volley position on your side.',
            ok: 'Nearly. Move all the way up to the volley position, about 2-3 m from the net, and stay on your side.',
            bad: 'Staying back gives the attack away. After a good lob, both of you move up to the net.',
          },
        },
      ],
      tip: 'Deep lob over your head? Turn, run back and let the glass help you, then lob back and take the net.',
    },

    {
      id: 'out-ball',
      level: 1,
      rally: { shots: [{ path: [[7.5, 12.8], [2.8, 3.6, 'b'], [2.5, 1.6]], h: 'mid' }] },
      title: 'In or out?',
      setup: 'You are both at the net. The opponent at the back on the {left} hits a hard, flat ball. It is still rising as it passes you at shoulder height.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: P.oppRNet },
        ball: { pos: [6.6, 12.4], h: 'mid', trail: [[2.5, 1.6], [6.6, 12.4]], predict: [[6.6, 12.4], [8.4, 20]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'What do you do?',
          options: [
            { text: 'Volley it back', rating: 'bad', feedback: 'By playing it you have rescued the opponent\'s mistake. This ball was going to hit the back glass without bouncing, so it was out.' },
            { text: 'Get out of the way and leave it', rating: 'best', feedback: 'Right! If the ball hits the glass before it bounces in the court, it is out. Get out of the way and win the point.' },
            { text: 'Let it come off the back glass, then play it', rating: 'bad', feedback: 'No need. It hits the glass before bouncing, so the point is already yours. Only play balls off the glass that have bounced in the court first.' },
          ],
        },
      ],
      tip: 'The ball must bounce in the court before it touches any wall. If a hard ball is going to hit the glass without bouncing, leave it.',
    },

    {
      id: 'serve-return',
      level: 1,
      title: 'Returning serve',
      setup: 'You are receiving serve on the {right}. The server serves diagonally from their side, then runs forward to the net. Their partner is already at the net.',
      scene: {
        players: { you: [7.6, 18.7], partner: [2.5, 13.5], opp1: [2.8, 1.5], opp2: P.oppRNet },
        ball: { pos: [7.4, 17.6], h: 'low', trail: [[2.8, 1.5], [6.8, 15.4], [7.4, 17.6]], bounces: [[6.8, 15.4]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'Which return do you play?',
          options: [
            { text: 'A low, soft return at the server\'s feet', rating: 'best', feedback: 'Good choice. The server is running forward. A low ball at their feet makes them volley upwards, which puts them in a weak position.' },
            { text: 'A lob over the net player', rating: 'best', feedback: 'Also a good choice. A lob over the net player makes them turn and run back, which gives you time. Just make sure it is deep.' },
            { text: 'A hard drive straight at the net player', rating: 'bad', feedback: 'The net player is waiting for exactly this. They will volley it down at your feet or into the open court.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          scene: { players: { opp1: [3.0, 6.0] } },
          context: 'The server is running in to the net.',
          prompt: 'You go for the low return. Tap where it should land.',
          best: ['mid-L'], ok: ['mid-M', 'net-L'],
          feedback: {
            best: 'Spot on: cross-court and low, at the incoming server\'s feet and away from the net player.',
            ok: 'Not bad, but the best spot is cross-court, at the server\'s feet as they arrive. The further you are from that, the easier their volley.',
            bad: 'Risky. Near the net player it gets volleyed away, and a deep ball gives the server time to settle.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          context: 'Your return dips at the server\'s feet and they have to volley it up.',
          prompt: 'Tap where you should go now.',
          best: ['net-R'], ok: ['mid-R'],
          after: { players: { partner: P.partnerNet } },
          feedback: {
            best: 'Yes! Their volley will be weak, so move up to the net and join your partner.',
            ok: 'Good idea to move forward, but don\'t stop in no-man\'s land. Get all the way to the volley position.',
            bad: 'A weak volley from them is your chance to take the net. Don\'t stay back or leave your side open.',
          },
        },
      ],
      tip: 'Return low at the incoming server\'s feet or lob over the net player, then follow a good return up to the net.',
    },

    {
      id: 'partner-lobbed',
      level: 1,
      rally: { shots: [{ path: [[2.5, 12.8], [7.2, 3.4, 'b'], [7.5, 1.8]], h: 'mid' }] },
      title: 'Your partner is lobbed',
      setup: 'You are both at the net. The opponent on the {right} lobs over your partner on the {left}. It is too high and deep for your partner to smash.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: [7.5, 1.8] },
        ball: { pos: [2.6, 13.6], h: 'high', trail: [[7.5, 1.8], [2.6, 13.6]], predict: [[2.6, 13.6], [2.3, 18.3], [2.2, 20]], bounces: [[2.3, 18.3]] },
      },
      steps: [
        {
          type: 'choice', label: 'What now?',
          prompt: 'Your partner turns and runs back. What do you do?',
          options: [
            { text: 'Stay at the net, ready to volley', rating: 'bad', feedback: 'This leaves a big diagonal gap between you. The opponents will hit through the middle or at your feet. One up and one back is the weakest formation in padel.' },
            { text: 'Drop back too, so you are level with your partner', rating: 'best', feedback: 'Correct. Move as a team. When one of you is pushed back, the other goes back too, so you defend together and can attack again together.' },
            { text: 'Move to the middle of the net to cover both sides', rating: 'bad', feedback: 'You cannot cover the whole net alone, and your partner is left defending at the back on their own. Go back with them.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          scene: { players: { partner: [2.4, 17.8] } },
          prompt: 'Tap where you should go.',
          best: ['back-R'], ok: ['back-M'],
          feedback: {
            best: 'Perfect. Behind the service line on your side, level with your partner.',
            ok: 'Close, but stay on your own side so you each cover half the court.',
            bad: 'You need to be behind the service line, level with your partner. In no-man\'s land the ball will arrive at your feet.',
          },
        },
      ],
      tip: 'Move as a pair: both at the net or both at the back. Don\'t split up.',
    },

    {
      id: 'volley-both-back',
      level: 1,
      rally: { players: { opp2: [7.2, 2.6] }, shots: [{ path: [[7.5, 12.8], [7.3, 3.4, 'b'], [7.5, 1.6]], h: 'mid', players: { opp2: [7.5, 1.6] } }] },
      title: 'An easy volley',
      setup: 'You are both at the net and both opponents are at the back. The opponent on the {right} hits a slow, mid-height ball towards you.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: P.oppRBack },
        ball: { pos: [7.0, 12.2], h: 'mid', trail: [[7.5, 1.6], [7.0, 12.2]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'Which volley do you play?',
          options: [
            { text: 'A controlled volley, deep and down the middle', rating: 'best', feedback: 'Good. A controlled, deep volley keeps the opponents pinned at the back and keeps you in charge at the net.' },
            { text: 'Hit it as hard as you can into the back glass', rating: 'bad', feedback: 'In padel, power can work against you. A hard ball into the back glass comes back out and gives them an easy shot. Control and placement win points.' },
            { text: 'A short drop volley just over the net', rating: 'ok', feedback: 'It could win the point, but it is risky. If it isn\'t perfect, they will run in and reach it. A deep volley is the safer play.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'You play the controlled volley. Tap where it should land.',
          best: ['back-M', 'mid-M'], ok: ['back-L', 'back-R', 'mid-L', 'mid-R'],
          feedback: {
            best: 'Down the middle: they may hesitate over who takes it, and they have no angles to work with.',
            ok: 'Fine, it\'s deep enough to keep them back. But the middle gives them fewer angles and can cause confusion.',
            bad: 'Too short. A short volley brings them forward with an easy ball. Keep it deep.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should be for the next ball.',
          best: ['net-R'], ok: ['net-M'],
          feedback: {
            best: 'Stay at the net, on your side. It\'s the best place to be in padel.',
            ok: 'Stay at the net, but keep your side covered. Your partner covers the other half.',
            bad: 'Don\'t give up the net! While the opponents are at the back, you are in control.',
          },
        },
      ],
      tip: 'Placement beats power. Deep volleys to the middle keep the opponents back, while hitting hard into the back glass gives them a rebound.',
    },

    // ---------------------------------------------------------------- LEVEL 2
    {
      id: 'bandeja',
      level: 2,
      rally: { shots: [{ path: [[2.5, 12.8], [2.8, 3.0, 'b'], [2.5, 1.6]], h: 'mid' }] },
      title: 'The bandeja',
      setup: 'You are at the net on the {right}. An opponent at the back plays a lob that isn\'t very deep. It will come down around your service line.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: P.oppRBack },
        ball: { pos: [7.4, 14.8], h: 'high', trail: [[2.5, 1.6], [7.4, 14.8]], predict: [[7.4, 14.8], [7.6, 17.6]], bounces: [[7.6, 17.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'You can reach it in the air by taking a few steps back. Which shot do you play?',
          options: [
            { text: 'A bandeja: a controlled overhead with slice', rating: 'best', feedback: 'Correct. The bandeja keeps the ball low and deep, so you stay in control and keep your place at the net.' },
            { text: 'A full-power flat smash', rating: 'bad', feedback: 'From behind the service line a flat smash usually bounces high off the back glass and comes back to them. You also lose your balance and your place at the net.' },
            { text: 'Let it bounce and play it off the back glass', rating: 'ok', feedback: 'Safe, but you give up the net. When you can comfortably reach a lob in the air, take it with a bandeja.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          scene: { players: { you: [7.6, 14.6] } },
          prompt: 'Tap where your bandeja should land.',
          best: ['back-L'], ok: ['back-M', 'back-R'],
          feedback: {
            best: 'Excellent. Deep and cross-court into the corner. It stays low off the glass and keeps them back.',
            ok: 'Deep is right. Cross-court into the corner is even better: it is the longest distance, so you have more margin for error and more time to recover.',
            bad: 'Too short. A bandeja that lands in front of their service line lets them attack your feet.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should go after the bandeja.',
          best: ['net-R'], ok: ['mid-R'],
          feedback: {
            best: 'Yes. The main job of the bandeja is to give you time to get back to the net.',
            ok: 'Keep going. Get all the way back to the volley position, not stuck in no-man\'s land.',
            bad: 'After the bandeja, go straight back to the net. That is the whole point of the shot.',
          },
        },
      ],
      tip: 'Mid-depth lob? A bandeja played deep into the corner, then straight back to the net. Save the big smash for short balls.',
    },

    {
      id: 'chiquita',
      level: 2,
      rally: { players: { opp1: [2.7, 5.2], opp2: [7.3, 5.4] }, shots: [{ path: [[2.5, 18.4], [2.5, 7.2]], h: 'low', players: { opp1: [2.5, 7.2], opp2: [7.5, 7.2] } }] },
      title: 'Winning back the net',
      setup: 'Both opponents are at the net and you are both at the back. A ball comes to you on the {right} after bouncing, at about knee height.',
      scene: {
        players: { you: [7.5, 18.4], partner: [2.5, 18.4], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [7.2, 17.6], h: 'low', trail: [[2.5, 7.2], [6.6, 15.2], [7.2, 17.6]], bounces: [[6.6, 15.2]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'Which shot gives you the best chance of winning back the net?',
          options: [
            { text: 'A chiquita: a soft, low ball that dips at their feet', rating: 'best', feedback: 'Exactly. A chiquita forces the net players to volley upwards, and that gives you time to move forward.' },
            { text: 'A lob over their heads', rating: 'ok', feedback: 'A valid option, and a common way to win back the net. But this ball is low and in front of you, which is perfect for a chiquita and keeps up the pressure.' },
            { text: 'A hard, flat drive between them', rating: 'bad', feedback: 'Hard balls to net players come straight back. Against players at the net, soft and low beats hard and flat.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'You play the chiquita. Tap where it should land.',
          best: ['net-M', 'mid-M'], ok: ['net-L', 'net-R', 'mid-L', 'mid-R'],
          feedback: {
            best: 'Perfect. Low and down the middle, at their feet. Both may go for it, or neither will.',
            ok: 'Good, at their feet. The middle is even better: it causes confusion and gives them fewer angles.',
            bad: 'A chiquita should dip just after the net, at their feet. A deep ball gives them time and an easy volley.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          context: 'Your chiquita dips and the opponent has to volley it upwards.',
          prompt: 'Tap where you should go now.',
          best: ['net-R'], ok: ['mid-R'],
          after: { players: { partner: P.partnerNet } },
          feedback: {
            best: 'Yes! A weak, rising volley from them means it\'s time to move up and win back the net together.',
            ok: 'Right idea, but keep going. Get to the volley position rather than waiting in no-man\'s land.',
            bad: 'This is your moment. After a good chiquita, move forward with your partner.',
          },
        },
      ],
      tip: 'Against two net players: soft and low at their feet (chiquita), then move up together.',
    },

    {
      id: 'middle-ball',
      level: 2,
      rally: { shots: [{ path: [[2.5, 12.8], [7.2, 3.0, 'b'], [7.5, 1.6]], h: 'mid' }] },
      title: 'Down the middle',
      setup: 'You are both at the net: you on the {right}, your partner on the {left}. {hands} An opponent hits a ball straight down the middle, between you.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: P.oppRBack },
        ball: { pos: [5.0, 12.0], h: 'mid', trail: [[7.5, 1.6], [5.0, 12.0]] },
      },
      steps: [
        {
          type: 'choice', label: 'Who takes it?',
          prompt: 'Who should take this ball?',
          // chosen by the app from who has their forehand in the middle (depends on side and hands)
          optionsBy: {
            you: [
              { text: 'You', rating: 'best', feedback: 'Right. Your forehand is in the middle and your partner\'s backhand is, so the middle ball is yours. Agree on this before the match.' },
              { text: 'Your partner', rating: 'ok', feedback: 'They can reach it, but it is a backhand for them and your forehand is in the middle. The usual rule is that the forehand in the middle takes it.' },
              { text: 'Both of you go for it, just in case', rating: 'bad', feedback: 'That is how rackets clash and balls get missed. Agree in advance who takes middle balls, and call it.' },
            ],
            partner: [
              { text: 'You', rating: 'ok', feedback: 'You can reach it, but it is a backhand for you. The usual rule is that the player whose forehand is in the middle takes it, and here that is your partner.' },
              { text: 'Your partner', rating: 'best', feedback: 'Right. Your partner\'s forehand is in the middle and yours is not, so they usually take it. Agree on this before the match.' },
              { text: 'Both of you go for it, just in case', rating: 'bad', feedback: 'That is how rackets clash and balls get missed. Agree in advance who takes middle balls, and call it.' },
            ],
            both: [
              { text: 'You', rating: 'ok', feedback: 'You both have your forehand in the middle, so either of you could take it. A common tie-breaker is that the player cross-court from the hitter takes it, because they see the ball for longer and have the better angle. Here that is your partner.' },
              { text: 'Your partner', rating: 'best', feedback: 'Good. You both have your forehand in the middle, so use a tie-breaker: the player cross-court from the hitter takes it, because they have the better angle. Here that is your partner. Agree on this before the match.' },
              { text: 'Both of you go for it, just in case', rating: 'bad', feedback: 'With two forehands in the middle, clashing rackets are even more likely. Agree a tie-breaker in advance, and call the ball.' },
            ],
            neither: [
              { text: 'You', rating: 'ok', feedback: 'Neither of you has your forehand in the middle, so there is no natural choice. A common tie-breaker is that the player cross-court from the hitter takes it, and here that is your partner.' },
              { text: 'Your partner', rating: 'best', feedback: 'Good. With two backhands in the middle, use a tie-breaker: the player cross-court from the hitter takes it, because they have the better angle. Here that is your partner. Middle balls are a weakness for this pair, so agree on it before the match.' },
              { text: 'Both of you go for it, just in case', rating: 'bad', feedback: 'That is how rackets clash and balls get missed. Agree in advance who takes middle balls, and call it.' },
            ],
          },
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'taker',
          prompt: '{taker_volleys} Tap where it should land.',
          best: ['back-M', 'mid-M'], ok: ['back-L', 'back-R'],
          feedback: {
            best: 'Good. Deep through the middle, which gives them no angles and possible confusion.',
            ok: 'Deep is good. Through the middle is even safer, because it gives them fewer angles.',
            bad: 'Too short or too wide. Volleying from the middle, keep it deep and central.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should be for the next ball.',
          best: ['net-R'], ok: ['net-M'],
          feedback: {
            best: 'Stay level with your partner at the net and cover your half.',
            ok: 'Stay at the net, but don\'t crowd your partner. Cover your own half.',
            bad: 'Stay at the net, level with your partner. Dropping back opens a gap.',
          },
        },
      ],
      tip: 'Agree before the match who takes the middle: usually the forehand in the middle, with the cross-court player as the tie-breaker. Then call the ball.',
    },

    {
      id: 'smash-finish',
      level: 2,
      rally: { shots: [{ path: [[7.5, 12.8], [7.0, 3.4, 'b'], [7.5, 1.6]], h: 'mid' }] },
      title: 'A short lob: finish it',
      setup: 'You are at the net. An opponent at the back tries a lob, but it is short and high. It will come down near the net, in front of you.',
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: P.oppRBack },
        ball: { pos: [7.2, 12.0], h: 'high', trail: [[7.5, 1.6], [7.2, 12.0]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'What do you do?',
          options: [
            { text: 'Smash it', rating: 'best', feedback: 'Yes! A short, high ball close to the net is the one you have been waiting for. Go for the smash.' },
            { text: 'Play a bandeja to keep it safe', rating: 'ok', feedback: 'Safe, but you are wasting a gift. Short, high balls near the net are the ones to finish.' },
            { text: 'Let it bounce, then play it', rating: 'bad', feedback: 'Letting it bounce gives the opponents time to recover and takes away your angle. Attack it in the air.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'You smash. Tap where it should land to give you the best chance of winning the point.',
          best: ['mid-L', 'mid-M', 'mid-R'], ok: ['net-L', 'net-R'],
          feedback: {
            best: 'Great. Around their service line, a hard smash bounces high, often over the back wall or out over the side, where it is hard to reach.',
            ok: 'A sharp angle can work, but it is a small target. Around their service line gives the most margin.',
            bad: 'Too deep. The ball hits the back glass soon after bouncing and comes back slowly. Aim around their service line so it bounces high and away.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'If they somehow get it back, where should you be? Tap the spot.',
          best: ['net-R'], ok: ['net-M', 'mid-R'],
          feedback: {
            best: 'Stay at the net, balanced and ready. Never admire your smash!',
            ok: 'Nearly. Recover to your normal volley position on your side.',
            bad: 'Don\'t drift back. After a smash, recover straight to the net.',
          },
        },
      ],
      tip: 'Short and high near the net? Smash it towards their service line, then recover to the net.',
    },

    // ---------------------------------------------------------------- LEVEL 3
    {
      id: 'vibora',
      level: 3,
      // played from your forehand side: the left for a right-hander, the right for a left-hander
      authoredSide: 'left',
      handedSide: true,
      rally: { shots: [{ path: [[7.5, 12.8], [7.2, 3.0, 'b'], [7.5, 1.6]], h: 'mid' }] },
      title: 'The víbora',
      setup: 'This time you are playing on the {left} at the net. An opponent lobs over your {right} (forehand) shoulder at medium depth. You have time to get into position.',
      scene: {
        players: { you: [2.5, 12.8], partner: [7.5, 12.8], opp1: P.oppLBack, opp2: P.oppRBack },
        ball: { pos: [2.8, 14.6], h: 'high', trail: [[7.5, 1.6], [2.8, 14.6]], predict: [[2.8, 14.6], [2.6, 17.4]], bounces: [[2.6, 17.4]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'Which overhead do you play?',
          options: [
            { text: 'A víbora: a faster overhead with side-spin', rating: 'best', feedback: 'Correct. The víbora is more attacking than the bandeja. With side-spin it skids off the side glass and stays low, which makes it hard to return.' },
            { text: 'A bandeja to the middle', rating: 'ok', feedback: 'Safe and solid, but you have time and you are in a good position. A víbora puts more pressure on them.' },
            { text: 'A flat smash for a winner', rating: 'bad', feedback: 'From behind the service line a flat smash rarely wins outright. It bounces off the back glass and gives them an easy ball.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'Tap where the víbora should land.',
          best: ['back-R'], ok: ['back-M', 'mid-R'],
          feedback: {
            best: 'Cross-court into the corner where the back and side glass meet. With side-spin it skids off the side glass and stays low.',
            ok: 'Decent, but cross-court into the far corner makes the side-spin work for you off the side glass.',
            bad: 'The víbora works best cross-court and deep into the corner. Short or down-the-line balls give them an easy reply.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should go after the víbora.',
          best: ['net-L'], ok: ['net-M', 'mid-L'],
          feedback: {
            best: 'Back to the net on your side (the {left}). Keep the pressure on.',
            ok: 'Nearly. Recover fully to the volley position on the {left}.',
            bad: 'Recover to the net on the {left}. You are playing the {left} side in this one!',
          },
        },
      ],
      tip: 'The víbora is the attacking cousin of the bandeja: side-spin, cross-court into the corner, then back to the net.',
    },

    {
      id: 'defend-smash',
      level: 3,
      rally: { players: { you: [7.4, 18.4] }, shots: [{ path: [[7.4, 18.4], [7.5, 8.2]], h: 'high', players: { you: [7.5, 17.6] } }] },
      title: 'Defending a smash',
      setup: 'You are at the back on the {right}. An opponent at the net smashes hard and flat. The ball will bounce in front of you, then fly up off the back glass.',
      scene: {
        players: { you: [7.5, 17.6], partner: [2.5, 17.8], opp1: [2.5, 7.5], opp2: [7.5, 8.2] },
        ball: { pos: [7.3, 15.0], h: 'mid', trail: [[7.5, 8.2], [7.3, 15.0]], predict: [[7.3, 15.0], [7.4, 16.6], [7.6, 20], [7.4, 17.4]], bounces: [[7.4, 16.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'How do you deal with it?',
          options: [
            { text: 'Step in and volley it before it bounces', rating: 'bad', feedback: 'A hard, flat smash is very difficult to volley, and you lose the help of the glass.' },
            { text: 'Back right up against the glass', rating: 'bad', feedback: 'Too close. The ball comes off the glass right on top of you, leaving no room to swing.' },
            { text: 'Keep your distance from the glass and play it as it comes off', rating: 'best', feedback: 'Correct. Give the ball space: stay a step or two from the glass, side-on, and play it as it comes back out towards you.' },
            { text: 'Hit it hard after the bounce, before the glass', rating: 'ok', feedback: 'Very hard against a fast smash. The glass slows the ball down, so use it.' },
          ],
        },
        {
          type: 'choice', label: 'Which shot?',
          scene: {
            players: { you: [7.8, 18.4] },
            ball: { pos: [7.4, 17.4], h: 'mid', trail: [[7.4, 16.6], [7.6, 20], [7.4, 17.4]], bounces: [[7.4, 16.6]] },
          },
          context: 'The ball comes off the glass towards you. Both opponents are still at the net.',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A deep defensive lob', rating: 'best', feedback: 'Yes. A deep lob takes the opponents away from the net and resets the point.' },
            { text: 'A chiquita at their feet', rating: 'ok', feedback: 'Possible, but after a hard smash you are often off balance. A deep lob buys more time.' },
            { text: 'A hard drive at the net player', rating: 'bad', feedback: 'They are waiting at the net. A hard ball gets volleyed straight back for a winner.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'You play the lob. Tap where it should land.',
          best: ['back-L', 'back-M', 'back-R'], ok: [],
          feedback: {
            best: 'Deep, behind their service line. They have to turn and run back, and the point starts again.',
            bad: 'A short lob is the worst ball in padel: they will smash it. Aim deep.',
          },
        },
      ],
      tip: 'Against a hard smash, give the glass room to work: stay away from it, let the ball rebound, then reset with a deep lob.',
    },

    {
      id: 'bajada',
      level: 3,
      rally: { players: { you: [7.4, 16.0] }, shots: [{ path: [[2.5, 17.4], [2.5, 7.2]], h: 'low' }] },
      title: 'The bajada',
      setup: 'You are at the back on the {right}. An opponent\'s lob was a little too long: it bounced deep and is coming high off the back glass, which gives you time.',
      scene: {
        players: { you: [7.6, 17.0], partner: [2.5, 17.4], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [7.4, 17.8], h: 'high', trail: [[2.5, 7.2], [7.2, 18.6], [7.5, 20], [7.4, 17.8]], bounces: [[7.2, 18.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'The ball is high off the glass and you are in position. What do you play?',
          options: [
            { text: 'A bajada: attack it with an overhead as it comes off the glass', rating: 'best', feedback: 'Correct. A high rebound off the back glass is a chance to attack. The bajada lets you hit down and take control of the point.' },
            { text: 'A defensive lob', rating: 'ok', feedback: 'Safe, but a high, comfortable rebound is your chance to attack. Don\'t defend every ball.' },
            { text: 'Wait for it to drop and bounce again', rating: 'bad', feedback: 'It has already bounced once. If it bounces again, you lose the point.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'Tap where the bajada should land.',
          best: ['mid-M', 'mid-L'], ok: ['mid-R', 'back-L', 'back-M'],
          feedback: {
            best: 'Low and hard at their feet, down the middle or cross-court. Volleys from down there are weak.',
            ok: 'It puts them under pressure, but at their feet (around their service line) is harder to deal with.',
            bad: 'Too close to their rackets or too easy to reach. Aim low at their feet.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          context: 'Your bajada forces a weak volley.',
          prompt: 'Tap where you should go now.',
          best: ['net-R'], ok: ['mid-R'],
          after: { players: { partner: P.partnerNet } },
          feedback: {
            best: 'Yes. You have turned defence into attack, so take the net with your partner.',
            ok: 'Good, but go all the way to the volley position.',
            bad: 'After a weak volley from them, move up and take the net.',
          },
        },
      ],
      tip: 'A high, slow rebound off the back glass is an attacking chance: play a bajada at their feet and move up.',
    },

    // ================================================================ PHASE 2 ADDITIONS
    // ---------------------------------------------------------------- LEVEL 1
    {
      id: 'serve',
      level: 1,
      title: 'Your serve',
      setup: 'It is your serve, from the {right} side of your court. Your partner waits at the net on the {left}. The receiver is diagonally opposite you.',
      rally: { players: { you: [7.2, 18.9] } },
      scene: {
        players: { you: [7.2, 19.4], partner: P.partnerNet, opp1: [2.4, 1.6], opp2: P.oppRNet },
        ball: { pos: [7.0, 19.0], h: 'low' },
      },
      steps: [
        {
          type: 'choice', label: 'The rules',
          prompt: 'How do you have to serve?',
          options: [
            { text: 'Bounce the ball, then hit it underarm at or below waist height', rating: 'best', feedback: 'Correct. Bounce the ball behind your service line, then hit it at or below waist height, diagonally into the opponent\'s service box.' },
            { text: 'Throw it up and hit it overhead, like in tennis', rating: 'bad', feedback: 'Not allowed. Overhead serves are illegal in padel. The serve is underarm and hit at or below waist height after a bounce.' },
            { text: 'Drop it and hit it before it bounces', rating: 'bad', feedback: 'The ball has to bounce on the ground behind the service line before you hit the serve.' },
          ],
        },
        {
          type: 'aim', label: 'Where to serve', hitter: 'you',
          context: 'The serve must land in the box diagonally opposite you: on the {left} as you look at it, between the net and their service line.',
          prompt: 'Tap where your serve should land.',
          best: ['mid-L'], ok: ['mid-M'],
          feedback: {
            best: 'Deep in the box, close to the side glass. The ball comes off the glass into the receiver\'s body, which makes a strong return difficult.',
            ok: 'Down the centre, towards the T, is a good target too. Just be careful, because half of this area is the wrong box.',
            bad: 'That is either a fault or an easy serve. It must land in the diagonal box (on the {left}), and a short serve just sits up to be attacked.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'You have served. Tap where you should go.',
          best: ['net-R'], ok: ['mid-R'],
          feedback: {
            best: 'Yes. Follow your serve to the net, so your team takes the net together.',
            ok: 'Keep going all the way to the volley position. If you stop in no-man\'s land, the return will land at your feet.',
            bad: 'After serving, move forward to the net on your side. That is the big advantage of serving in padel.',
          },
        },
      ],
      tip: 'Serve underarm after a bounce, deep into the diagonal box towards the glass, then follow it to the net.',
    },

    {
      id: 'side-glass',
      level: 1,
      title: 'Off the side glass',
      setup: 'You are both at the back and the opponents are at the net. An opponent volleys cross-court. The ball bounces in your court on the {right} and is heading for the side glass.',
      rally: { players: { opp1: [2.7, 6.0], opp2: [7.3, 6.2] }, shots: [{ path: [[2.5, 18.4], [2.5, 7.2]], h: 'low', players: { opp1: [2.5, 7.2], opp2: [7.5, 7.2] } }] },
      scene: {
        players: { you: [7.2, 18.2], partner: [2.5, 18.4], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [9.1, 15.6], h: 'low', trail: [[2.5, 7.2], [8.4, 14.6], [9.1, 15.6]], predict: [[9.1, 15.6], [10, 16.8], [8.2, 18.3]], bounces: [[8.4, 14.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'What do you do?',
          options: [
            { text: 'Rush forward and hit it before it reaches the side glass', rating: 'ok', feedback: 'Possible, but you would be hitting on the run with very little angle. Letting it come off the glass gives you more time.' },
            { text: 'Let it hit the side glass, then play it as it comes back out', rating: 'best', feedback: 'Correct. The side glass slows the ball and sends it back towards the middle. Wait for it, stay side-on, and play it as it comes out.' },
            { text: 'Leave it, because it has hit the wall so it is out', rating: 'bad', feedback: 'It bounced in the court first, so it is still in play. A ball is only out if it hits a wall before bouncing.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'The ball comes off the side glass towards the back {right}. Tap where you should be to play it.',
          best: ['back-R'], ok: ['mid-R', 'back-M'],
          feedback: {
            best: 'Good. Stay behind the ball and give it space to come off the glass towards you.',
            ok: 'Close, but give the ball more room. It is coming back towards the back {right} corner, so get behind it.',
            bad: 'The ball comes off the side glass towards the back {right} of your court. Get behind it.',
          },
        },
        {
          type: 'choice', label: 'Which shot?',
          scene: { ball: { pos: [8.2, 18.3], h: 'mid', trail: [[8.4, 14.6], [10, 16.8], [8.2, 18.3]], bounces: [[8.4, 14.6]] } },
          context: 'The ball comes off the glass at a comfortable height. Both opponents are still at the net.',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A deep lob over the opponents', rating: 'best', feedback: 'Yes. Against two net players, a deep lob pushes them back and lets your team move up.' },
            { text: 'A soft, low ball at their feet', rating: 'ok', feedback: 'Good if you can keep it really low. From deep in the corner a lob is the safer choice.' },
            { text: 'A hard drive between them', rating: 'bad', feedback: 'Hard balls to players at the net just come straight back.' },
          ],
        },
      ],
      tip: 'If the ball has bounced first, the walls are on your side: let it come off the glass and play it as it comes out.',
    },

    // ---------------------------------------------------------------- LEVEL 2
    {
      id: 'shift-with-ball',
      level: 2,
      title: 'Move with the ball',
      setup: 'You are both at the net: your partner on the {left}, you on the {right}. Your partner\'s volley has pushed an opponent deep into the corner on the {left}, close to the side glass.',
      rally: { shots: [{ path: [[2.5, 12.8], [1.4, 3.4, 'b'], [1.6, 1.6]], h: 'mid', players: { opp1: [1.6, 1.6] } }] },
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: [1.6, 1.6], opp2: [7.0, 2.0] },
        ball: { pos: [1.6, 1.6], h: 'mid' },
      },
      steps: [
        {
          type: 'move', label: 'Where to move',
          prompt: 'Before the opponent hits, tap where you should move to.',
          best: ['net-M'], ok: ['net-R'],
          after: { players: { partner: [2.0, 12.6] } },
          feedback: {
            best: 'Exactly. As a team you shift towards the side the ball is on. Your partner covers the line and you close the middle, which is the most common target.',
            ok: 'You are at the net, which is good, but you are leaving a gap in the middle. Shift across towards the ball\'s side.',
            bad: 'Stay at the net, but slide across towards the middle so you and your partner move together with the ball.',
          },
        },
        {
          type: 'choice', label: 'Who covers what?',
          prompt: 'Now that you have both shifted, who covers what?',
          options: [
            { text: 'Your partner covers the line, you cover the middle', rating: 'best', feedback: 'Right. The player on the ball side covers the line, and the other player closes the middle. That leaves only a very difficult cross-court angle open.' },
            { text: 'You both cover the middle', rating: 'bad', feedback: 'That leaves the line on the {left} wide open for an easy pass.' },
            { text: 'You cover your own line on the {right}', rating: 'bad', feedback: 'From the far corner, a ball down your line has to cross the whole court, so it is the least likely shot. The middle and your partner\'s line are the threats.' },
          ],
        },
      ],
      tip: 'Move with the ball as if you were tied together with a rope: the ball-side player covers the line, the other closes the middle.',
    },

    {
      id: 'split-opponents',
      level: 2,
      title: 'One up, one back',
      setup: 'You are at the net on the {right}. The opponents are split: one is at the net, the other is stuck in no-man\'s land in the middle of their half. The ball comes to you at a good volley height.',
      rally: { players: { opp2: [7.4, 2.2] }, shots: [{ path: [[7.5, 12.8], [7.2, 3.6, 'b'], [7.0, 5.2]], h: 'mid', players: { opp2: [7.0, 5.2] } }] },
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLNet, opp2: [7.0, 5.2] },
        ball: { pos: [7.0, 12.2], h: 'mid', trail: [[7.0, 5.2], [7.0, 12.2]] },
      },
      steps: [
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'Tap where your volley should land.',
          best: ['mid-R', 'mid-M'], ok: ['back-L', 'net-R'],
          feedback: {
            best: 'Yes: at the feet of the player stuck in no-man\'s land, or through the gap between the two of them. They are out of position, so make them pay.',
            ok: 'That can work, but the player stuck in the middle of the court is the weak spot. Aim at their feet.',
            bad: 'Hitting near the net player gives them an easy volley. Attack the player stuck in no-man\'s land.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should be for the next ball.',
          best: ['net-R'], ok: ['net-M'],
          feedback: {
            best: 'Stay at the net on your side and get ready to finish the point.',
            ok: 'Stay at the net, but keep your own side covered.',
            bad: 'Keep the net! You are on top in this point.',
          },
        },
      ],
      tip: 'When the opponents split, attack the player in no-man\'s land, at their feet.',
    },

    {
      id: 'lob-net-huggers',
      level: 2,
      title: 'Too close to the net',
      setup: 'You are both at the back. The opponents have crept right up to the net, waiting to volley. The ball comes to you on the {right} at a comfortable height.',
      rally: { players: { opp1: [2.5, 7.0], opp2: [7.5, 7.0] }, shots: [{ path: [[2.5, 18.5], [2.5, 8.6]], h: 'low', players: { opp1: [2.5, 8.6], opp2: [7.5, 8.8] } }] },
      scene: {
        players: { you: [7.5, 18.3], partner: [2.5, 18.5], opp1: [2.5, 8.6], opp2: [7.5, 8.8] },
        ball: { pos: [7.2, 17.4], h: 'mid', trail: [[2.5, 8.6], [6.8, 15.6], [7.2, 17.4]], bounces: [[6.8, 15.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Which shot?',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A lob over them', rating: 'best', feedback: 'Yes. Players this close to the net are very hard to beat with low balls, but they are exposed over the top. A lob forces them to turn and run.' },
            { text: 'A soft chiquita at their feet', rating: 'ok', feedback: 'Very hard to keep low enough when they are this close. They will reach it early and volley it down.' },
            { text: 'A hard drive at them', rating: 'bad', feedback: 'At this distance they will block it straight back at your feet.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          prompt: 'Tap where your lob should land.',
          best: ['back-L', 'back-M', 'back-R'], ok: ['mid-L', 'mid-M', 'mid-R'],
          feedback: {
            best: 'Deep over the top. They have to retreat all the way to the back.',
            ok: 'It gets over them, but deeper is safer. They can still back-pedal and smash a lob of medium depth.',
            bad: 'That lands right in front of them!',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Your lob sails over them. Tap where you should go now.',
          best: ['net-R'], ok: ['mid-R'],
          after: { players: { partner: P.partnerNet } },
          feedback: {
            best: 'Exactly. Take the net from them while they chase the lob.',
            ok: 'Keep going, all the way to the volley position.',
            bad: 'This is the moment to take the net. Move up together.',
          },
        },
      ],
      tip: 'If the opponents hug the net, go over them with a deep lob, then take the net.',
    },

    // ---------------------------------------------------------------- LEVEL 3
    {
      id: 'cambio',
      level: 3,
      title: 'Switch! (the cambio)',
      setup: 'You are both at the net. A lob goes over your partner on the {left}, deep into the corner. Your partner is slow to turn, and you have the better angle to chase it.',
      rally: { shots: [{ path: [[2.5, 12.8], [7.2, 3.4, 'b'], [7.5, 1.8]], h: 'mid' }] },
      scene: {
        players: { you: P.youNet, partner: P.partnerNet, opp1: P.oppLBack, opp2: [7.5, 1.8] },
        ball: { pos: [2.4, 14.2], h: 'high', trail: [[7.5, 1.8], [2.4, 14.2]], predict: [[2.4, 14.2], [1.8, 18.6], [1.6, 20]], bounces: [[1.8, 18.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'What now?',
          prompt: 'What do you do?',
          options: [
            { text: 'Run diagonally behind your partner to chase it, and call "switch!"', rating: 'best', feedback: 'Correct: the cambio. From your side you run diagonally and get a better view of the ball, while your partner crosses over to cover your side. Always call it.' },
            { text: 'Leave it for your partner, because it is their side', rating: 'ok', feedback: 'That is the default, but here you have the better angle and your partner is slow to turn. Talk to each other and switch.' },
            { text: 'Both of you run back towards the ball', rating: 'bad', feedback: 'Then nobody covers the {right} side. One player chases, the other switches.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should go to play the lob.',
          best: ['back-L'], ok: ['back-M'],
          after: { players: { partner: [7.6, 17.6] } },
          feedback: {
            best: 'Yes. Get into the corner behind where your partner was, ready to play the ball off the glass. Your partner crosses over to the {right}.',
            ok: 'Nearly. The ball is heading into the back {left} corner, so get right behind it.',
            bad: 'The lob is going deep into the back {left} corner. That is where you need to be.',
          },
        },
        {
          type: 'choice', label: 'After the switch',
          context: 'You are now on the {left} and your partner is on the {right}.',
          prompt: 'You lob back deep. What next?',
          options: [
            { text: 'Stay on your new sides until the point ends', rating: 'best', feedback: 'Right. Stay on your new sides until the point ends (or until there is a calm moment to switch back). Swapping back mid-rally causes confusion.' },
            { text: 'Sprint straight back to your usual sides', rating: 'bad', feedback: 'Then you cross paths in the middle of the point and leave gaps. Stay on your new sides.' },
            { text: 'Both of you stand in the middle', rating: 'bad', feedback: 'That leaves both lines wide open.' },
          ],
        },
      ],
      tip: 'If you have the better angle, chase the lob diagonally and call "switch!". Your partner crosses over to cover your side.',
    },

    {
      id: 'contra-pared',
      level: 3,
      title: 'The contra-pared',
      setup: 'You are at the back on the {right}. A fast ball bounced deep and has passed you, low and close to your back glass. You cannot turn to hit it towards the net.',
      rally: { players: { you: [7.2, 16.8] }, shots: [{ path: [[2.5, 17.8], [2.5, 7.2]], h: 'low' }] },
      scene: {
        players: { you: [7.0, 17.6], partner: [2.5, 17.8], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [7.8, 19.4], h: 'low', trail: [[2.5, 7.2], [7.6, 17.2], [7.8, 19.4]], bounces: [[7.6, 17.2]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'What can you do?',
          options: [
            { text: 'Hit it into your own back glass so it rebounds over the net', rating: 'best', feedback: 'Correct! The contra-pared is legal: you can hit the ball into your own glass, as long as it then goes over the net without touching the ground again. It is a last-resort escape.' },
            { text: 'Let it go, because there is nothing you can do', rating: 'bad', feedback: 'Not in padel! You can play it into your own back glass and keep the point alive.' },
            { text: 'Wait for it to come back off the glass', rating: 'ok', feedback: 'Only if it has enough pace to come back out. Low, slow balls often die in the corner.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          context: 'Your contra-pared floats over the net. It is a weak ball and both opponents are at the net.',
          prompt: 'Tap where you should be for their reply.',
          best: ['back-R'], ok: ['back-M'],
          feedback: {
            best: 'Right. A contra-pared is a defensive escape, so expect an attack. Stay back on your side, ready to defend.',
            ok: 'Stay back, but cover your own side. Your partner has the {left}.',
            bad: 'Don\'t rush forward after a weak ball. They will attack it, so stay back and defend.',
          },
        },
      ],
      tip: 'Beaten at the back? You can hit the ball into your own glass (contra-pared) as long as it then flies over the net.',
    },

    {
      id: 'play-outside',
      level: 3,
      title: 'Out of the court',
      setup: 'You are playing on a court with open exits beside the net. An opponent\'s smash bounces near your service line on the {right} and flies out of the court over the side wall.',
      rally: { players: { you: [7.4, 14.6] }, shots: [{ path: [[7.4, 14.6], [7.0, 8.0]], h: 'high', players: { you: [7.6, 15.4] } }] },
      scene: {
        players: { you: [7.6, 15.4], partner: [2.5, 15.8], opp1: P.oppLNet, opp2: [7.0, 8.0] },
        ball: { pos: [9.6, 14.0], h: 'high', trail: [[7.0, 8.0], [8.6, 13.0], [9.6, 14.0]], predict: [[9.6, 14.0], [10.9, 15.2]], bounces: [[8.6, 13.0]] },
      },
      steps: [
        {
          type: 'choice', label: 'Hit or leave?',
          prompt: 'The ball is leaving the court. What do you do?',
          options: [
            { text: 'Run out through the exit and play it back before it bounces twice', rating: 'best', feedback: 'Yes! On courts with exits you may leave the court to play the ball, as long as it has not bounced a second time. Your shot has to go back into the opponents\' court.' },
            { text: 'Give up the point', rating: 'bad', feedback: 'Not on a court with exits! You can chase the ball outside and play it back.' },
            { text: 'Wait for it to come back off the mesh', rating: 'bad', feedback: 'It is going over the wall. Once it is out of the court, it is not coming back.' },
          ],
        },
        {
          type: 'aim', label: 'Where to hit', hitter: 'you',
          scene: { players: { you: [10.8, 15.0] } },
          context: 'You are outside the court, off balance, with both opponents at the net.',
          prompt: 'Tap where your return should land.',
          best: ['back-L', 'back-M', 'back-R'], ok: ['mid-M'],
          feedback: {
            best: 'A high, deep lob back into their court gives you time to get back inside.',
            ok: 'It is in, but from outside the court you need time. A high, deep lob is better.',
            bad: 'From outside the court you are out of position. A short ball will be put away while you are still running back.',
          },
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Your lob goes back in. Tap where you should run to.',
          best: ['back-R'], ok: ['back-M', 'mid-R'],
          feedback: {
            best: 'Get back into the court on your side, behind the service line, ready to defend.',
            ok: 'You are back in, but get behind the service line on your own side.',
            bad: 'Get back in and cover your side at the back. Your partner has been defending alone!',
          },
        },
      ],
      tip: 'On courts with exits, a ball that leaves the court is not lost: chase it, lob it back deep, and sprint back in.',
    },

    // ================================================================ DOUBLE-WALL REBOUNDS
    {
      id: 'double-wall',
      level: 2,
      title: 'Back glass, then side glass',
      setup: 'You are both at the back and the opponents are at the net. An opponent plays a deep ball into your back {right} corner. It bounces, hits the back glass, then the side glass.',
      rally: { players: { opp1: [2.7, 6.0], opp2: [7.3, 6.2] }, shots: [{ path: [[2.5, 17.8], [2.5, 7.2]], h: 'low', players: { opp1: [2.5, 7.2], opp2: [7.5, 7.2] } }] },
      scene: {
        players: { you: [8.4, 17.4], partner: [2.5, 17.8], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [9.7, 19.6], h: 'mid', trail: [[2.5, 7.2], [8.7, 18.0], [9.4, 20], [9.7, 19.6]], predict: [[9.7, 19.6], [10, 19.1], [6.0, 16.0]], bounces: [[8.7, 18.0]] },
      },
      steps: [
        {
          type: 'choice', label: 'Read the walls',
          prompt: 'The ball has come off the back glass and is heading for the side glass. What do you do?',
          options: [
            { text: 'Stay deep in the corner and play it now, off the back glass', rating: 'bad', feedback: 'It is about to hit the side glass and change direction. If you stay in the corner, it comes off the side glass at you or behind you, leaving no room to swing.' },
            { text: 'Step out of the corner and let it come off the side glass too', rating: 'best', feedback: 'Correct. After two walls the ball comes out slowly towards the middle of the court. Move out of the corner, stay side-on and let it come to you.' },
            { text: 'Leave it, because after two walls it is dead', rating: 'bad', feedback: 'It is still in play. After bouncing, a ball can hit as many of your walls as it likes. You just have to play it before it bounces again.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'The ball will come off the side glass towards the middle. Tap where you should wait for it.',
          best: ['back-M'], ok: ['mid-M', 'back-R'],
          feedback: {
            best: 'Good. Behind the ball\'s path, out of the corner, so it comes towards you and you can step into it.',
            ok: 'Not quite. Too far forward and the ball reaches you late and low; too deep in the corner and it passes in front of you. Wait behind its path, towards the middle.',
            bad: 'The ball comes out of the {right} corner towards the middle of your half. Wait just behind its path.',
          },
        },
        {
          type: 'choice', label: 'Which shot?',
          scene: { ball: { pos: [6.2, 16.2], h: 'mid', trail: [[9.4, 20, 'g'], [10, 19.1], [6.2, 16.2]] } },
          context: 'The ball drifts out of the corner at a comfortable height. Both opponents are still at the net.',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A deep lob over the opponents', rating: 'best', feedback: 'Yes. With both opponents at the net, a deep lob pushes them back and gives your team time to move up.' },
            { text: 'A soft, low ball at their feet', rating: 'ok', feedback: 'It can work if you keep it really low, but a lob is the safer choice.' },
            { text: 'A hard drive between them', rating: 'bad', feedback: 'Hard balls to players at the net come straight back.' },
          ],
        },
      ],
      tip: 'Back glass then side glass? Get out of the corner. After two walls the ball comes out slowly towards the middle, so wait for it there.',
    },

    {
      id: 'side-back',
      level: 3,
      title: 'Side glass, then back glass',
      setup: 'You are at the back on the {right} and the opponents are at the net. A cross-court ball bounces near your service line, hits the side glass first, then runs on into the back glass.',
      rally: { players: { you: [7.2, 16.4] }, shots: [{ path: [[2.5, 17.8], [2.5, 7.2]], h: 'low' }] },
      scene: {
        players: { you: [7.6, 17.0], partner: [2.5, 17.8], opp1: P.oppLNet, opp2: P.oppRNet },
        ball: { pos: [9.8, 17.4], h: 'mid', trail: [[2.5, 7.2], [8.0, 15.6], [9.8, 17.4]], predict: [[9.8, 17.4], [10, 17.6], [8.9, 20], [8.3, 19.2]], bounces: [[8.0, 15.6]] },
      },
      steps: [
        {
          type: 'choice', label: 'Read the walls',
          prompt: 'How do you read this one?',
          options: [
            { text: 'It will die deep, close to the back glass, so turn and follow it into the corner', rating: 'best', feedback: 'Correct. Side glass first, then back glass: the ball loses pace and stays deep, close to the back glass. Turn with it, stay low and be patient.' },
            { text: 'Wait in the middle for it to come out towards you', rating: 'bad', feedback: 'After side glass then back glass, the ball usually stays deep and close to the back glass. If you wait in the middle, it never reaches you.' },
            { text: 'Play it off the side glass before it reaches the back glass', rating: 'ok', feedback: 'Possible if you are already there, but it is a fast, awkward ball. Following it to the back glass gives you more time.' },
          ],
        },
        {
          type: 'move', label: 'Where to move',
          prompt: 'Tap where you should be to play it as it comes off the back glass.',
          best: ['back-R'], ok: ['back-M'],
          feedback: {
            best: 'Yes. Deep in the {right} corner, beside the ball\'s path, ready to play it as it comes off the back glass.',
            ok: 'Close, but the ball stays near the {right} corner. Get a little closer to it.',
            bad: 'Too far forward. This ball ends up deep, by the back glass in the {right} corner.',
          },
        },
        {
          type: 'choice', label: 'Which shot?',
          scene: { ball: { pos: [8.3, 19.2], h: 'low', trail: [[10, 17.6, 'g'], [8.9, 20], [8.3, 19.2]] } },
          context: 'The ball comes off the back glass low and slow, close to the wall. Both opponents are at the net.',
          prompt: 'Which shot do you play?',
          options: [
            { text: 'A high, deep defensive lob', rating: 'best', feedback: 'Yes. From a deep, awkward position, lift it high and deep to buy time.' },
            { text: 'A contra-pared into your own back glass', rating: 'ok', feedback: 'Only if it is too tight to the glass to play forwards. Here you have just enough room for a lob.' },
            { text: 'A hard drive at the net player', rating: 'bad', feedback: 'From deep in the corner, a hard drive gets volleyed straight back.' },
          ],
        },
      ],
      tip: 'Side glass then back glass? The ball dies deep in the corner: turn, follow it in, and lob.',
    },
  ];

  window.PADEL = { LEVELS, SCENARIOS };
})();
