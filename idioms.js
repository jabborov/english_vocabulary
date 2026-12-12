// Idioms, grouped by lesson. Text is kept as given.
// p = idiom, def = meaning, also = other forms, note = usage note, s = separable (S), ex = examples
window.IDIOMS_DATA = {
  '01': {
    title: 'Lesson 1',
    items: [
      { p: 'to get in/to get on', def: 'to enter or to board a vehicle',
        note: 'To get in is used for cars, to get on is used for all other forms of transportation.',
        ex: [
          "It's easiest to get in the car from the driver's side. The door on the other side doesn't work well.",
          'I always get on the bus to work at 34th Street.'
        ] },
      { p: 'to get out of/to get off', def: 'to leave or to descend from a vehicle',
        note: 'To get out of is used for cars, to get off is used for all other forms of transportation.',
        ex: [
          "Why don't we stop and get out of the car for a while?",
          'Helen got off the train at the 42nd Street terminal.'
        ] },
      { p: 'to put on', def: 'to place on oneself (usually said of clothes)', s: true,
        ex: [
          'Mary put on her coat and left the room.',
          'Put your hat on before you leave the house.'
        ] },
      { p: 'to take off', def: 'to remove (usually said of clothes)', s: true,
        ex: [
          'John took off his jacket as he entered the office.',
          'Take your sweater off. The room is very warm.'
        ] },
      { p: 'to call up', def: 'to telephone', also: 'to give someone a call', s: true,
        note: 'To call can be used instead of to call up, as in the first example below.',
        ex: [
          "I forgot to call up Mr. Jones yesterday I'd better call him now.",
          "Call me up tomorrow, Jane. We'll arrange a time to have lunch together.",
          'I promise to give you a call as soon as I arrive in New York.'
        ] },
      { p: 'to turn on', def: 'to start or cause to function', also: 'to switch on', s: true,
        ex: [
          "Please turn on the light; it's too dark in here.",
          'Do you know who turned the air conditioning on?'
        ] },
      { p: 'to turn off', def: 'to cause to stop functioning', also: 'to switch off, to shut off', s: true,
        note: 'Turn on and turn off, as well as their related forms, are used for things that flow, such as electricity, water, gas, etc.',
        ex: [
          'Please turn off the light when you leave the room.',
          'Are you really listening to the radio, or should I turn it off?'
        ] },
      { p: 'right away', def: 'very soon; immediately', also: 'at once',
        ex: [
          "Dad says that dinner will be ready right away, so we'd better wash our hands and set the table.",
          'Tell Will to come to my office right away. I must see him immediately.',
          'Stop playing that loud music at once!'
        ] },
      { p: 'to pick up', def: 'to lift from the floor, table, etc., with one\'s fingers', s: true,
        ex: [
          'Harry picked up the newspaper that was on the front doorstep.',
          'Could you pick your toy up before someone falls over it?'
        ] },
      { p: 'sooner or later', def: 'eventually, after a period of time',
        ex: [
          "If you study English seriously, sooner or later you'll become fluent.",
          "I'm too tired to do my homework now; I'm sure I'll do it sooner or later."
        ] },
      { p: 'to get up', def: 'to arise, to rise from a bed',
        note: 'For the last definition a noun phrase must separate the verb and particle.',
        ex: [
          'Carlo gets up at seven o\'clock every morning.',
          'At what time should we get the children up tomorrow?'
        ] },
      { p: 'at first', def: 'in the beginning, originally',
        ex: [
          'At first English was difficult for him, but later he made great progress.',
          'I thought at first that it was Sheila calling, but then I realized that it was Betty.'
        ] }
    ],
    exercises: {
      // A: multiple choice. hl = the italicized words in the sentence; ans = index of the answer
      // (the answers were not in the pasted text: they are the expressions from this lesson that fit the sentence)
      a: {
        title: 'A. Choose the appropriate idiomatic expression to substitute for the italicized word or words in each sentence below.',
        items: [
          { q: "His alarm clock is always set for six o'clock. He arises at the same time every day.", hl: ['arises'], opts: ['turns off', 'gets up', 'puts on'], ans: 1 },
          { q: 'She telephoned her friend to tell him about the meeting. They decided to drive there together.', hl: ['telephoned'], opts: ['turned on', 'took off', 'called up'], ans: 2 },
          { q: "It's 4 P.M. now, and this important letter must be mailed today. Can you take it to the post office immediately?", hl: ['immediately'], opts: ['at first', 'right away', 'sooner or later'], ans: 1 },
          { q: 'Be sure to switch off the light before you leave the house.', hl: ['to switch off'], opts: ['to turn off', 'to take off', 'to get off'], ans: 0 },
          { q: 'Pat placed her new hat on her head while looking in the mirror.', hl: ['placed', 'on her head'], opts: ['picked up', 'put on', 'gets on'], ans: 1 },
          { q: 'Remove your jacket and sit down for a few minutes.', hl: ['Remove'], opts: ['Turn on', 'Get on', 'Take off'], ans: 2 },
          { q: 'I want to stay unmarried for a while, but I hope to get married eventually.', hl: ['eventually'], opts: ['sooner or later', 'right away', 'at first'], ans: 0 },
          { q: 'In the beginning I thought that it was Bob who was in the car.', hl: ['In the beginning'], opts: ['To get on', 'At once', 'At first'], ans: 2 },
          { q: 'He boarded the bus at Broadway and 79th Street.', hl: ['boarded'], opts: ['got off', 'got on', 'picked up'], ans: 1 },
          { q: 'John took the pencil with his fingers and began to write a note.', hl: ['took', 'with his fingers'], opts: ['turned on', 'got off', 'picked up'], ans: 2 }
        ]
      },
      // B: fill in the blanks. ___ = a blank; ans = the answers in order (not in the pasted text, see above)
      b: {
        title: 'B. Fill in each blank with the appropriate form of an idiomatic expression from this unit.',
        paras: [
          "Jean's alarm clock makes a loud ringing noise. She ___ the alarm clock immediately after it rings each morning. However, she doesn't rise from bed ___. She waits a few minutes before she ___.",
          'Jean enjoys lying in bed for a while, but ___ she gets up. Then she ___ the bedroom light and goes to her closet. She ___ her pajamas and ___ her work clothes.'
        ],
        ans: ['turns off', 'right away', 'gets up', 'sooner or later', 'turns on', 'takes off', 'puts on']
      }
    }
  },
  '02': {
    title: 'Lesson 2',
    items: [
      { p: 'to dress up', def: 'to wear formal clothes, to dress very nicely',
        ex: [
          'We should definitely dress up to go to the theater.',
          "You don't have to dress up for Mike's party."
        ] },
      { p: 'at last', def: 'finally, after a long time',
        ex: [
          'We waited for hours and then the train arrived at last.',
          "Now that I am sixteen, at last I can drive my parents' car."
        ] },
      { p: 'as usual', def: 'as is the general case, as is typical',
        ex: [
          'George is late for class as usual. This seems to happen every day.',
          "As usual, Dora received first prize in the swimming contest. It's the third consecutive year that she has won."
        ] },
      { p: 'to find out', def: 'get information about, to determine', s: true,
        note: 'This idiom is separable only when a pronoun is used, as in the second example.',
        ex: [
          'Will you please try to find out what time the airplane arrives?',
          "I'll call right now to find it out."
        ] },
      { p: 'to look at', def: "give one's attention to; to watch",
        ex: [
          'The teacher told us to look at the blackboard and not at our books.',
          'I like to walk along a country road at night and look at the stars.'
        ] },
      { p: 'to look for', def: 'to try to find, to search for',
        note: 'An adverb phrase such as all over can be put between the verb and preposition, as in the second example. However, the idiom cannot be separated by a noun or pronoun.',
        ex: [
          "He's spent over an hour looking for the pen that he lost.",
          "So there you are! We've looked all over for you."
        ] },
      { p: 'all right', def: 'acceptable, fine; yes, okay',
        note: 'This idiom can also be spelled alright in informal usage.',
        ex: [
          'He said that it would be all right to wait in her office until she returned.',
          'Do you want me to turn off the TV? Alright, if you insist.'
        ] },
      { p: 'all along', def: 'all the time, from the beginning (without change)',
        ex: [
          "She knew all along that we'd never agree with his plan.",
          "You're smiling! Did you know all along that I'd give you a birthday present?"
        ] },
      { p: 'little by little', def: 'gradually, slowly', also: 'step by step',
        ex: [
          "Karen's health seems to be improving little by little.",
          'If you study regularly each day, step by step your vocabulary will increase.'
        ] },
      { p: 'to tire out', def: 'to make very weary due to difficult conditions or hard effort', also: 'to wear out', s: true,
        ex: [
          'The hot weather tired out the runners in the marathon.',
          'Does studying for final exams wear you out? It makes me feel worn out!'
        ] },
      { p: 'to call on', def: 'to ask for a response from; to visit', also: 'to drop in on',
        ex: [
          "Jose didn't know the answer when the teacher called on him.",
          'Last night several friends called on us at our home.',
          "Why don't we drop in on Sally a little later?"
        ] },
      { p: 'never mind', def: "don't be concerned about it; ignore what was just said",
        ex: [
          'When he spilled his drink on my coat, I said, "Never mind. It needs to be cleaned anyway."',
          "So you weren't listening to me again. Never mind; it wasn't important."
        ] }
    ]
  }
};
