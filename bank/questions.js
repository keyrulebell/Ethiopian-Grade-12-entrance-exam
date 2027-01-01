// ============================================================
// CENTRAL QUESTION BANK - canonical source for every exam mode.
// index.html loads the published copy at questions.js as a separate script,
// so the page itself stays small and the bank can be cached on its own.
// Edit this file, then run `node build.js` to regenerate the published bank,
// sitemap.xml and dist/.
//
// This public bank contains ONLY original practice questions written for this
// app. It carries no third-party or sourced past-paper material. Any sourced
// material is held separately in a private archive and is not distributed in
// this repository or its history; see docs/source-permission.md.
//
// Note: a preview that blocks external <script src> files cannot run the app
// from this folder. Open the deployed site, or serve the folder over a local
// web server, to see the app working.
//
// Schema for each question:
//   q, options[4], answer (0-3), explanation, topic, difficulty,
//   difficultyEstimated (optional; true for heuristic estimates),
//   source ('practice')
// Original practice questions are never labelled as past papers.
// ============================================================

// ===================== QUESTION BANK =====================
// PROVENANCE RULE (do not break):
//   Every question must carry a `source` field.
//     source: 'practice' -> original question written for this app. It is NOT
//                           taken from or verified against a real past paper.
//   Never describe a 'practice' item as an authentic past-exam question.
//   Do not commit third-party or sourced past-paper material to this public
//   repository. See docs/source-permission.md for the standing rule.
// =========================================================

const BANK_GUIDE = {
  "provenance": [
    {
      "key": "practice",
      "label": "Original practice question",
      "detail": "Written for this app and modelled on the entrance-exam format. It is NOT copied from, or verified against, an authentic past examination paper."
    }
  ],
  "difficulty": [
    {
      "key": "Foundation",
      "label": "Foundation",
      "detail": "Single-step recall or direct application of a formula."
    },
    {
      "key": "Intermediate",
      "label": "Intermediate",
      "detail": "Requires choosing the right method, a conversion, or two linked steps."
    },
    {
      "key": "Advanced",
      "label": "Advanced",
      "detail": "Multi-step reasoning, a less familiar context, or a common trap."
    }
  ],
  "difficultyNote": "Difficulty labels on original practice questions are authored.",
  "note": "This public bank contains original practice questions written for this app only. No third-party or sourced past-paper material is included in this repository.",
  "practiceReview": {
    "status": "answer-checked",
    "detail": "Every original practice question is written for this app and answer-checked item by item. Its options are checked so the correct answer does not depend on option order or position. These items remain original practice questions and are never presented as sourced past papers.",
    "optionBalance": "Practice answer positions are balanced across A–D within every subject; a letter position is never a clue to the correct answer."
  },
  "coverageNote": "Every subject in this public bank is covered by original practice questions only. QUESTION_BANK.coverage records the per-subject count.",
  "patterns": [
    {
      "subject": "Mathematics",
      "topics": [
        "Quadratic equations and roots",
        "Sequences and series",
        "Percentages, simple and compound interest",
        "Coordinate geometry",
        "Trigonometric identities",
        "Logarithms and indices"
      ]
    },
    {
      "subject": "English Language",
      "topics": [
        "Verb tense and agreement",
        "Active/passive voice",
        "Synonyms, antonyms and idioms",
        "Prepositions and phrasal verbs",
        "Reported speech and conditionals",
        "Error identification"
      ]
    },
    {
      "subject": "Physics",
      "topics": [
        "SI units",
        "Kinematics (SUVAT)",
        "Forces, work, energy and power",
        "Electric circuits (Ohm's law, series/parallel)",
        "Density and pressure",
        "Wave and sound properties"
      ]
    },
    {
      "subject": "Chemistry",
      "topics": [
        "Moles and molar mass",
        "pH and acids/bases",
        "Oxidation states and redox",
        "Periodic trends",
        "Chemical bonding",
        "Balancing equations and organic naming"
      ]
    },
    {
      "subject": "Biology",
      "topics": [
        "Cell organelles and processes",
        "Photosynthesis and respiration",
        "Human organ systems",
        "Genetics and inheritance",
        "Hormones and reproduction",
        "Nutrition and blood groups"
      ]
    },
    {
      "subject": "Economics",
      "topics": [
        "Scarcity and opportunity cost",
        "Demand and supply",
        "Market structures",
        "National income (GDP)",
        "Money, banking and inflation",
        "Public finance and trade"
      ]
    },
    {
      "subject": "Geography",
      "topics": [
        "Map scale and coordinates",
        "Plate tectonics and landforms",
        "Rivers and lakes of Ethiopia",
        "Weather versus climate",
        "Natural resources and energy",
        "Time and longitude"
      ]
    },
    {
      "subject": "Civics & Government",
      "topics": [
        "The FDRE Constitution",
        "Federalism and regional states",
        "Separation of powers",
        "Rights, responsibilities and suffrage",
        "Democratic processes and integrity",
        "International organisations and sustainable development"
      ]
    },
    {
      "subject": "Scholastic Aptitude",
      "topics": [
        "Number and letter series",
        "Analogies",
        "Odd one out",
        "Word and number coding",
        "Work and rate problems",
        "Logical deduction and direction sense"
      ]
    },
    {
      "subject": "History",
      "topics": [
        "Aksum and Ge'ez",
        "Zagwe and Lalibela",
        "Menelik II and Adwa",
        "Italian occupation and resistance",
        "The 1974 revolution and the Derg",
        "The 1995 federal order"
      ]
    }
  ]
};

const EXAM = {
  mathematics: {
    label: "Mathematics",
    focus: "Original practice bank — algebra, sequences, finance, geometry",
    questions: [
      {
        q: "Solve for x: x² − 5x + 6 = 0.",
        options: ["x = 2 or x = 3", "x = −2 or x = −3", "x = 1 or x = 6", "x = −1 or x = −6"],
        answer: 0,
        explanation: "Look for two numbers whose product is 6 and whose sum is −5: these are −2 and −3. Hence x² − 5x + 6 = (x − 2)(x − 3) = 0, so x = 2 or x = 3. Substitute both values back to check. A frequent slip is to quote the factor signs as the roots without actually solving x − 2 = 0 and x − 3 = 0.",
        topic: "Algebra — quadratic equations",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A sum of Birr 8,000 is invested at 5% simple interest per annum. What is the interest earned after 3 years?",
        options: ["Birr 1,000", "Birr 1,200", "Birr 1,400", "Birr 400"],
        answer: 1,
        explanation: "Use I = P × r × t with the rate as a decimal: 8,000 × 0.05 × 3 = Birr 1,200. The question asks for interest only; the final amount would be 9,200 birr. Writing 5% as 5 rather than 0.05 is the most common error here.",
        topic: "Finance — simple interest",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The 10th term of the arithmetic sequence 3, 7, 11, 15, … is:",
        options: ["37", "39", "40", "43"],
        answer: 1,
        explanation: "The first term is a₁ = 3 and the common difference is d = 4. Use aₙ = a₁ + (n − 1)d: a₁₀ = 3 + 9 × 4 = 39. The (n − 1) matters — after the first term there are only nine further steps to reach the tenth term.",
        topic: "Sequences — arithmetic progression",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The value of log₁₀ 1000 is:",
        options: ["10", "3", "100", "0.3"],
        answer: 1,
        explanation: "log₁₀ 1000 asks: 10 raised to what power gives 1000? Because 10³ = 1000, the answer is 3. The pattern 10¹ = 10, 10² = 100, 10³ = 1000 makes this immediate; 0.3 would describe 10^0.3, a value close to 2, not 1000.",
        topic: "Logarithms",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Using π = 22/7, the area of a circle with radius 7 cm is:",
        options: ["44 cm²", "154 cm²", "308 cm²", "22 cm²"],
        answer: 1,
        explanation: "Area = πr² = (22/7) × 7² = (22/7) × 49 = 154 cm². The value 44 cm² is the circumference (2πr), and 308 cm² comes from accidentally using the diameter. Square the radius before multiplying by π.",
        topic: "Geometry — circles",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "If sin θ = 3/5 and θ is acute, then cos θ equals:",
        options: ["3/4", "4/3", "4/5", "5/4"],
        answer: 2,
        explanation: "From sin²θ + cos²θ = 1: cos²θ = 1 − 9/25 = 16/25, so cos θ = 4/5. We take the positive root because θ is acute. Equivalently this is the classic 3–4–5 right triangle; 4/3 and 5/4 are the reciprocal ratios (secant and cosecant), not cosine.",
        topic: "Trigonometry — identities",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The least common multiple (LCM) of 12 and 18 is:",
        options: ["24", "30", "36", "216"],
        answer: 2,
        explanation: "Write the prime factorisations: 12 = 2² × 3 and 18 = 2 × 3². The LCM takes the highest power of each prime: 2² × 3² = 36. The product 216 is a common multiple but not the least; taking the lowest powers instead would give the GCD, 6.",
        topic: "Number theory — LCM and GCD",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Solve the inequality 2x − 3 < 7.",
        options: ["x < 5", "x > 5", "x < 2", "x > 2"],
        answer: 0,
        explanation: "Add 3 to both sides to get 2x < 10, then divide by 2: x < 5. The sign keeps its direction because we divided by a positive number; it would flip only for a negative divisor. Test x = 4 (works) and x = 6 (fails) to confirm the direction.",
        topic: "Algebra — linear inequalities",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The angles of a triangle are in the ratio 2 : 3 : 4. The largest angle is:",
        options: ["60°", "90°", "80°", "100°"],
        answer: 2,
        explanation: "The angles of any triangle sum to 180°. The ratio parts total 2 + 3 + 4 = 9, so one part is 180° ÷ 9 = 20°. The largest angle is four parts: 4 × 20° = 80°. Check: 40° + 60° + 80° = 180°.",
        topic: "Geometry — angles in a triangle",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The sum of the geometric series 1 + 2 + 4 + … + 64 is:",
        options: ["63", "255", "128", "127"],
        answer: 3,
        explanation: "The terms are 2⁰ through 2⁶, so there are seven terms. Using Sₙ = a(rⁿ − 1)/(r − 1): S₇ = 1(2⁷ − 1)/(2 − 1) = 128 − 1 = 127. The value 128 is the next power of two and is a tempting distractor; for this series the sum is always one less than the next power.",
        topic: "Sequences — geometric progression",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A straight line passes through (2, 3) and (6, 11). What is its y-intercept?",
        options: ["−1", "1", "2", "3"],
        answer: 0,
        explanation: "Gradient m = (11 − 3)/(6 − 2) = 8/4 = 2. Substitute (2, 3) into y = 2x + c: 3 = 4 + c, so c = −1. Check with the other point: 2(6) − 1 = 11 ✓. Reversing both coordinate differences when finding the gradient is fine as long as the order is the same in numerator and denominator.",
        topic: "Coordinate geometry — straight lines",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Birr 10,000 is invested at 10% per annum compounded annually. What is its value after 2 years?",
        options: ["Birr 12,000", "Birr 10,200", "Birr 11,000", "Birr 12,100"],
        answer: 3,
        explanation: "For annual compounding, A = P(1 + r)ⁿ = 10,000(1.10)² = Birr 12,100. Year by year: 11,000 after year one, then 10% of 11,000 (= 1,100) added gives 12,100. The extra 100 birr over simple interest is interest earned on the first year's interest.",
        topic: "Finance — compound interest",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If f(x) = x² − 2x, then f(x + 1) − f(x) equals:",
        options: ["2x − 1", "2x + 1", "2x", "4x − 1"],
        answer: 0,
        explanation: "First f(x + 1) = (x + 1)² − 2(x + 1) = x² + 2x + 1 − 2x − 2 = x² − 1. Then f(x + 1) − f(x) = (x² − 1) − (x² − 2x) = 2x − 1. Expand the bracket fully before collecting like terms — forgetting to square the whole (x + 1) is the usual error.",
        topic: "Functions",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If α and β are the roots of x² − 5x + 6 = 0, what is α² + β²?",
        options: ["13", "19", "25", "30"],
        answer: 0,
        explanation: "From the coefficients, α + β = 5 and αβ = 6. Use the identity α² + β² = (α + β)² − 2αβ = 25 − 12 = 13. This avoids finding the roots individually; you can verify since the roots are 2 and 3 and 4 + 9 = 13.",
        topic: "Algebra — roots of equations",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Solve 2^(2x) − 6·2^x + 8 = 0.",
        options: ["x = 1 or x = 3", "x = 0 or x = 3", "x = 2 or x = 4", "x = 1 or x = 2"],
        answer: 3,
        explanation: "Let t = 2^x (so t > 0). Since 2^(2x) = (2^x)² = t², the equation becomes t² − 6t + 8 = 0 = (t − 2)(t − 4), giving t = 2 or t = 4. Back-substitute: 2^x = 2 gives x = 1 and 2^x = 4 gives x = 2. Both are valid because t is positive.",
        topic: "Algebra — exponential equations",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A car travels from A to B at 60 km/h and returns along the same road at 40 km/h. Its average speed for the whole journey is:",
        options: ["50 km/h", "55 km/h", "45 km/h", "48 km/h"],
        answer: 3,
        explanation: "Average speed is total distance ÷ total time, not the arithmetic mean of the two speeds. Let one way be d km: total distance = 2d and total time = d/60 + d/40 = d(2 + 3)/120 = d/24. Hence average speed = 2d ÷ (d/24) = 48 km/h. Equal distances give the harmonic mean 2ab/(a + b) = 4800/100 = 48.",
        topic: "Rates — average speed",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "What is the remainder when 2⁵⁰ is divided by 7?",
        options: ["1", "2", "4", "6"],
        answer: 2,
        explanation: "Examine powers of 2 modulo 7: 2¹ ≡ 2, 2² ≡ 4, 2³ ≡ 8 ≡ 1, and then the cycle repeats every three powers. Since 50 = 3 × 16 + 2, 2⁵⁰ has the same remainder as 2², which is 4. Working with the repeating cycle is far quicker than expanding 2⁵⁰.",
        topic: "Number theory — remainders",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  english: {
    label: "English Language",
    focus: "Original practice bank — grammar, vocabulary and comprehension",
    questions: [
      {
        q: "Choose the correct passive form: 'The students clean the laboratory every day.'",
        options: ["The laboratory is cleaned by the students every day.", "The laboratory was cleaned by the students every day.", "The laboratory is being cleaned by the students every day.", "The laboratory has cleaned by the students every day."],
        answer: 0,
        explanation: "The active verb 'clean' is simple present, so the passive uses 'am/is/are + past participle'. The singular subject 'laboratory' takes 'is cleaned'. 'Was cleaned' shifts the tense to the past, while 'is being cleaned' implies it is happening at this moment rather than routinely.",
        topic: "Grammar — passive voice",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The synonym of 'abundant' is:",
        options: ["scarce", "plentiful", "rare", "tiny"],
        answer: 1,
        explanation: "'Abundant' means present in large quantities, so 'plentiful' matches. 'Scarce' and 'rare' are near-opposites, and 'tiny' describes size rather than quantity. Learning synonyms and antonyms as pairs is the fastest way to build this section's vocabulary.",
        topic: "Vocabulary — synonyms",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The antonym of 'ancient' is:",
        options: ["antique", "modern", "old", "historic"],
        answer: 1,
        explanation: "'Ancient' means very old, so its opposite is 'modern'. The words 'antique', 'old' and 'historic' are close in meaning to ancient; they are distractors testing whether you noticed the word 'antonym' rather than 'synonym'.",
        topic: "Vocabulary — antonyms",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which of the following is spelled correctly?",
        options: ["Neccessary", "Necessary", "Necesary", "Neccesary"],
        answer: 1,
        explanation: "'Necessary' has one 'c' and a double 's'; a common memory aid is 'one collar, two sleeves'. The other options either double the c or omit an s. Spelling items reward careful visual checking rather than relying on how the word sounds.",
        topic: "Spelling",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Choose the correct preposition: 'She is very good ___ mathematics.'",
        options: ["in", "at", "on", "for"],
        answer: 1,
        explanation: "With a named subject or skill the standard collocation is 'good at': 'good at mathematics'. 'Good in' can appear in other contexts such as 'good in class', but it is not the form expected here. Preposition questions usually test fixed combinations rather than logic.",
        topic: "Grammar — prepositions",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which sentence is grammatically correct?",
        options: ["He don't like coffee.", "He doesn't likes coffee.", "He doesn't like coffee.", "He not like coffee."],
        answer: 2,
        explanation: "For a third-person singular subject in the present simple negative, use 'doesn't' followed by the base form of the verb: 'He doesn't like coffee.' After 'doesn't' the -s ending is dropped, so 'doesn't likes' is wrong, and 'don't' does not agree with 'he'.",
        topic: "Grammar — subject–verb agreement",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which sentence uses the correct tense?",
        options: ["She has been working at the bank since 2015.", "She is working at the bank since 2015.", "She works at the bank since 2015.", "She worked at the bank since 2015."],
        answer: 0,
        explanation: "'Since 2015' marks an action that began in the past and still continues, which requires a perfect tense. 'Has been working' (present perfect continuous) also emphasises the duration. Simple present and present continuous do not combine with 'since' for this meaning, and simple past would imply the job has ended.",
        topic: "Grammar — tenses",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Choose the correct verb: 'Neither the teacher nor the students ___ present at the meeting.'",
        options: ["was", "is", "were", "be"],
        answer: 2,
        explanation: "With 'neither … nor', the verb agrees with the nearer subject. 'Students' is plural and is nearer, so 'were' is correct. If the order were reversed to 'Neither the students nor the teacher', the verb would be 'was'. This is a classic agreement trap.",
        topic: "Grammar — subject–verb agreement",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Choose the active voice form of: 'The report was written by her.'",
        options: ["She writes the report.", "She is writing the report.", "She wrote the report.", "The report writes her."],
        answer: 2,
        explanation: "'Was written' is simple past passive, so the active version must keep that tense: 'She wrote the report.' Changing to 'writes' or 'is writing' changes the time frame, and 'The report writes her' wrongly reverses the roles.",
        topic: "Grammar — active/passive voice",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The idiom 'to break the ice' means:",
        options: ["to cause an accident", "to defeat an opponent", "to start a conversation in a social setting", "to stop a vehicle"],
        answer: 2,
        explanation: "'Break the ice' means to ease tension and get people talking in an awkward or unfamiliar social situation. The literal image of ice is not meant — idiom items test the figurative sense, so ignore the concrete wording.",
        topic: "Vocabulary — idioms",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Choose the correct passive form: 'They will build a new school next year.'",
        options: ["A new school will build by them next year.", "A new school was built by them next year.", "A new school is built by them next year.", "A new school will be built by them next year."],
        answer: 3,
        explanation: "The future passive is 'will be + past participle': 'A new school will be built by them next year.' The auxiliary 'be' carries the future tense while 'built' remains a participle. Options with 'is built' or 'was built' change the time frame.",
        topic: "Grammar — passive voice",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A person who loves and collects books is called a:",
        options: ["bibliophile", "misogynist", "philanthropist", "orator"],
        answer: 0,
        explanation: "'Bibliophile' combines roots meaning 'book' and 'lover'. A philanthropist loves humanity, an orator is a skilled public speaker, and a misogynist hates women. Recognising roots such as biblio- and phil- helps with many vocabulary items.",
        topic: "Vocabulary — word roots",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Change to reported speech: He said, 'I am tired.'",
        options: ["He said that he is tired.", "He said that he had been tired.", "He says that he was tired.", "He said that he was tired."],
        answer: 3,
        explanation: "When the reporting verb is past ('said'), the tense in the reported clause usually moves one step back: present 'am' becomes past 'was', and the pronoun 'I' becomes 'he'. 'Had been tired' would only be needed if the original sentence were 'I have been tired'.",
        topic: "Grammar — reported speech",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Choose the correct word: 'If I ___ you, I would study harder.'",
        options: ["am", "was", "were", "be"],
        answer: 2,
        explanation: "This is an unreal (second) conditional, which uses the past subjunctive 'were' for every subject: 'If I were you …'. 'Was' is common in speech but 'were' is the form expected in examinations. The main clause then uses 'would + base verb'.",
        topic: "Grammar — conditionals",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Choose the correct phrasal verb: 'The outdoor concert was ___ because of heavy rain, so it never took place.'",
        options: ["put off", "set off", "taken off", "called off"],
        answer: 3,
        explanation: "'Call off' means to cancel an event, so 'was called off' fits a concert cancelled by rain that never took place. 'Put off' means to postpone, which would suggest a later date rather than cancellation. 'Take off' refers to a plane departing (or removing clothing), and 'set off' means to begin a journey or trigger something.",
        topic: "Vocabulary — phrasal verbs",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Identify the error: 'Each of the students have a textbook.'",
        options: ["Each of the students", "have", "a textbook", "no error"],
        answer: 1,
        explanation: "'Each of the students' is singular, so the verb must be 'has': 'Each of the students has a textbook.' The plural noun 'students' inside the prepositional phrase tempts writers towards 'have', but the head of the subject phrase is 'Each'.",
        topic: "Grammar — error identification",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Choose the best word: 'The new tax was met with widespread ___ because farmers feared higher costs.'",
        options: ["acclaim", "enthusiasm", "approval", "opposition"],
        answer: 3,
        explanation: "The clue 'feared higher costs' signals a negative reaction, so 'opposition' is the only logical choice. 'Acclaim', 'approval' and 'enthusiasm' are all positive and contradict the reason given. Use the surrounding context rather than a word's general tone in cloze items.",
        topic: "Vocabulary — context and cloze",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Choose the correct word: 'Hardly had the exam begun ___ the lights went out.'",
        options: ["when", "than", "then", "while"],
        answer: 0,
        explanation: "The fixed correlative pair is 'hardly/scarcely … when', while 'no sooner' pairs with 'than'. The inversion 'Hardly had the exam begun' signals this structure. 'Then' and 'while' do not complete the idiom.",
        topic: "Grammar — inversion and correlatives",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  physics: {
    label: "Physics",
    focus: "Original practice bank — units, mechanics, electricity and waves",
    questions: [
      {
        q: "The SI unit of force is the:",
        options: ["Joule", "Watt", "Newton", "Pascal"],
        answer: 2,
        explanation: "Force is measured in newtons (N); from F = ma, one newton is 1 kg·m/s². The joule measures energy or work, the watt measures power, and the pascal measures pressure. Matching each quantity to its unit is a recurring exam skill.",
        topic: "SI units",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A car travels 150 km in 2 hours. What is its average speed?",
        options: ["60 km/h", "75 km/h", "80 km/h", "70 km/h"],
        answer: 1,
        explanation: "Average speed = total distance ÷ total time = 150 km ÷ 2 h = 75 km/h. Keep the units consistent (kilometres and hours). For a single constant-speed trip the formula applies directly; it is not an average of several speeds.",
        topic: "Mechanics — speed",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "According to Ohm's law, if the current through a resistor is 2 A and the resistance is 6 Ω, the potential difference is:",
        options: ["3 V", "8 V", "12 V", "0.33 V"],
        answer: 2,
        explanation: "Ohm's law states V = IR, so V = 2 A × 6 Ω = 12 V. Check the units: amperes × ohms = volts. Dividing instead of multiplying (giving 3 V) is a common sign of misreading the formula.",
        topic: "Electricity — Ohm's law",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Three resistors of 4 Ω, 6 Ω and 12 Ω are connected in series. Their equivalent resistance is:",
        options: ["2 Ω", "22 Ω", "12 Ω", "24 Ω"],
        answer: 1,
        explanation: "In series the same current flows through each resistor, so resistances simply add: 4 + 6 + 12 = 22 Ω. In parallel the reciprocal of the total is the sum of reciprocals and the answer is always smaller than the smallest resistor. Knowing which rule applies is the main test here.",
        topic: "Electricity — series circuits",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The work done by a force of 20 N moving an object 5 m in the direction of the force is:",
        options: ["4 J", "100 J", "25 J", "0.25 J"],
        answer: 1,
        explanation: "Work W = F × s × cosθ. With force and displacement in the same direction, cos 0° = 1, so W = 20 × 5 = 100 J. If the force were perpendicular to the motion, no work would be done even though a force is applied.",
        topic: "Mechanics — work",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The SI unit of electric current is the:",
        options: ["Volt", "Ohm", "Ampere", "Coulomb"],
        answer: 2,
        explanation: "Electric current is measured in amperes (A). Potential difference is measured in volts, resistance in ohms, and charge in coulombs, with 1 A = 1 C/s. Unit-identification questions reward memorising SI base and derived units.",
        topic: "SI units",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "An object of mass 500 g has a volume of 250 cm³. Its density is:",
        options: ["0.5 g/cm³", "2 g/cm³", "1.5 g/cm³", "1250 g/cm³"],
        answer: 1,
        explanation: "Density = mass ÷ volume = 500 g ÷ 250 cm³ = 2 g/cm³. Since water has density 1 g/cm³, this object is denser than water and would sink. The value 1,250 comes from multiplying instead of dividing.",
        topic: "Density",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A car starts from rest and accelerates uniformly at 2 m/s² for 5 seconds. Its final velocity is:",
        options: ["10 m/s", "7 m/s", "12 m/s", "2.5 m/s"],
        answer: 0,
        explanation: "Use v = u + at with u = 0 because it starts from rest: v = 0 + 2 × 5 = 10 m/s. Choosing the SUVAT equation that does not involve displacement avoids unnecessary work.",
        topic: "Mechanics — kinematics",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The kinetic energy of an object of mass 2 kg moving at 3 m/s is (KE = ½mv²):",
        options: ["9 J", "6 J", "18 J", "12 J"],
        answer: 0,
        explanation: "KE = ½ × 2 × 3² = 9 J. The velocity is squared but the mass is not, and the factor ½ must be included. The momentum of the same object is 6 kg·m/s — a different quantity, which is why 6 J is a distractor.",
        topic: "Mechanics — energy",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A force of 100 N acts over an area of 2 m². The pressure exerted is:",
        options: ["50 Pa", "200 Pa", "98 Pa", "0.02 Pa"],
        answer: 0,
        explanation: "Pressure P = F/A = 100 N ÷ 2 m² = 50 Pa, where 1 Pa = 1 N/m². Pressure rises when the same force acts over a smaller area — this is why a sharp blade cuts better than a blunt one.",
        topic: "Pressure",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Sound travels fastest through:",
        options: ["a vacuum", "air", "water", "a steel rail"],
        answer: 3,
        explanation: "Sound is a mechanical wave and travels fastest in solids, where particles are tightly packed and pass vibrations along quickly. It is slower in liquids, slower still in gases, and cannot travel through a vacuum at all. Steel therefore beats water and air.",
        topic: "Waves — sound",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A machine does 100 J of work in 5 seconds. Its power output is:",
        options: ["20 W", "500 W", "0.05 W", "95 W"],
        answer: 0,
        explanation: "Power = work ÷ time = 100 J ÷ 5 s = 20 W. One watt equals one joule per second, so power measures the rate of doing work, not the total work (100 J) or a multiplication of the two quantities.",
        topic: "Mechanics — power",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Which of the following is a vector quantity?",
        options: ["Speed", "Distance", "Velocity", "Mass"],
        answer: 2,
        explanation: "A vector has both magnitude and direction; velocity is speed with a direction. Speed, distance and mass have magnitude only and are scalars. Force, acceleration and displacement are other common vectors.",
        topic: "Mechanics — scalars and vectors",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A stone is dropped from rest from a height of 20 m. Taking g = 10 m/s² and ignoring air resistance, the time to reach the ground is:",
        options: ["2 s", "1 s", "4 s", "20 s"],
        answer: 0,
        explanation: "For a drop from rest, s = ½gt². With s = 20 m and g = 10 m/s²: 20 = 5t², so t² = 4 and t = 2 s. In the absence of air resistance the mass does not affect the fall time — a point often tested.",
        topic: "Mechanics — free fall",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A 1000 kg car moving at 20 m/s is brought to rest in 5 s. The magnitude of the average braking force is:",
        options: ["400 N", "100,000 N", "20,000 N", "4,000 N"],
        answer: 3,
        explanation: "First find the acceleration: a = (v − u)/t = (0 − 20)/5 = −4 m/s², where the minus sign indicates deceleration. Then F = ma = 1,000 × (−4) = −4,000 N, so the magnitude of the braking force is 4,000 N.",
        topic: "Mechanics — Newton's second law",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A 2 kg body is projected vertically upward at 20 m/s. Taking g = 10 m/s², the maximum height reached is:",
        options: ["10 m", "100 m", "40 m", "20 m"],
        answer: 3,
        explanation: "At the highest point the velocity is zero. Taking upward as positive, use v² = u² − 2gh: 0 = 20² − 2(10)h, so 20h = 400 and h = 20 m. Treating g as negative while also subtracting is the usual cause of a wrong sign here.",
        topic: "Mechanics — vertical motion",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A body covers 12 m in the third second and 20 m in the fifth second of its motion. Its uniform acceleration is:",
        options: ["2 m/s²", "10 m/s²", "8 m/s²", "4 m/s²"],
        answer: 3,
        explanation: "Distance in the nth second is sₙ = u + a(n − ½). So s₃ = u + 2.5a = 12 and s₅ = u + 4.5a = 20. Subtracting gives 2a = 8, hence a = 4 m/s² (and u = 2 m/s). The difference between distances in seconds three apart equals a × 3.",
        topic: "Mechanics — kinematics",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A 6 Ω resistor and a 3 Ω resistor are connected in parallel. Their equivalent resistance is:",
        options: ["9 Ω", "18 Ω", "4.5 Ω", "2 Ω"],
        answer: 3,
        explanation: "For parallel resistors, 1/R = 1/6 + 1/3 = 1/6 + 2/6 = 3/6 = 1/2, so R = 2 Ω. The answer must be smaller than the smaller resistor (3 Ω), which is a useful sanity check; 9 Ω would be the series result.",
        topic: "Electricity — parallel circuits",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  chemistry: {
    label: "Chemistry",
    focus: "Original practice bank — moles, acids, redox, bonding and trends",
    questions: [
      {
        q: "The pH of a 0.001 M solution of hydrochloric acid (HCl) is:",
        options: ["1", "3", "11", "4"],
        answer: 1,
        explanation: "HCl is a strong acid and dissociates completely, so [H⁺] = 0.001 M = 10⁻³ M. Then pH = −log[H⁺] = 3. The values 1 and 4 come from miscounting decimal places; write the concentration in standard form before taking the logarithm.",
        topic: "Acids and bases — pH",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Avogadro's number of particles is approximately:",
        options: ["6.02 × 10²³", "3.00 × 10⁸", "1.60 × 10⁻¹⁹", "9.81 × 10²"],
        answer: 0,
        explanation: "Avogadro's constant, Nₐ ≈ 6.022 × 10²³ mol⁻¹, is the number of particles in one mole of any substance. The speed of light (3.00 × 10⁸ m/s) and the electron charge (1.60 × 10⁻¹⁹ C) are other famous constants used as distractors.",
        topic: "The mole",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "In the reaction 2Mg + O₂ → 2MgO, magnesium is:",
        options: ["reduced", "oxidised", "a catalyst", "an inert gas"],
        answer: 1,
        explanation: "Magnesium goes from oxidation state 0 in Mg to +2 in MgO: it loses electrons and gains oxygen, so it is oxidised. Oxygen goes from 0 to −2 and is reduced. The mnemonic 'OIL RIG' means Oxidation Is Loss, Reduction Is Gain of electrons.",
        topic: "Redox reactions",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The molar mass of water (H₂O), given H = 1 and O = 16, is:",
        options: ["17 g/mol", "18 g/mol", "16 g/mol", "34 g/mol"],
        answer: 1,
        explanation: "Molar mass = 2(1) + 16 = 18 g/mol. Counting both hydrogen atoms is the key step; 17 g/mol results from counting only one. Molar mass in g/mol is numerically equal to the relative molecular mass.",
        topic: "The mole — molar mass",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Across a period from left to right in the periodic table, atomic radius generally:",
        options: ["increases", "decreases", "stays the same", "first increases then decreases"],
        answer: 1,
        explanation: "Across a period, nuclear charge increases while electrons enter the same shell, so the stronger attraction pulls the electron cloud inward and the radius decreases. Down a group a new shell is added and the radius increases. The two trends are often compared in one question.",
        topic: "Periodic trends",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The element with atomic number 6 is:",
        options: ["Nitrogen", "Oxygen", "Carbon", "Boron"],
        answer: 2,
        explanation: "Atomic number equals the number of protons. Carbon has 6 protons; nitrogen has 7, boron 5 and oxygen 8. Knowing the first twenty elements in order makes this style of question instantaneous.",
        topic: "Atomic structure",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which of the following is a noble gas?",
        options: ["Chlorine", "Helium", "Hydrogen", "Nitrogen"],
        answer: 1,
        explanation: "The noble gases are helium, neon, argon, krypton, xenon and radon. They have full outer electron shells and are therefore very unreactive. Helium is the lightest; chlorine and nitrogen are reactive non-metals.",
        topic: "Periodic table — groups",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The balanced equation for the complete combustion of methane is:",
        options: ["CH₄ + 2O₂ → CO₂ + 2H₂O", "CH₄ + O₂ → CO₂ + H₂O", "CH₄ + O₂ → CO + H₂O", "2CH₄ + O₂ → 2CO₂ + H₂"],
        answer: 0,
        explanation: "Balance carbon first (one on each side), then hydrogen (four H atoms on the left require 2H₂O), then oxygen: 2 O in CO₂ plus 2 O in 2H₂O gives four O atoms, so 2O₂ is needed. The final CH₄ + 2O₂ → CO₂ + 2H₂O checks every atom.",
        topic: "Chemical equations",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The element with atomic number 11 is:",
        options: ["Sodium", "Magnesium", "Aluminium", "Potassium"],
        answer: 0,
        explanation: "Sodium (Na) has atomic number 11; magnesium is 12, aluminium 13 and potassium 19. Sodium is a Group 1 alkali metal, which explains why it forms Na⁺ ions so readily.",
        topic: "Atomic structure",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The pH of a 0.01 M solution of sodium hydroxide (NaOH) is:",
        options: ["2", "10", "12", "7"],
        answer: 2,
        explanation: "NaOH is a strong base, so [OH⁻] = 0.01 M = 10⁻² M and pOH = 2. Since pH + pOH = 14 at 25 °C, pH = 12. Choosing 2 is the classic trap of reporting the pOH without the final subtraction.",
        topic: "Acids and bases — pH",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The only metal that is liquid at room temperature is:",
        options: ["Iron", "Aluminium", "Mercury", "Copper"],
        answer: 2,
        explanation: "Mercury (Hg) melts at about −39 °C, so it is liquid at room temperature; that is why it was used in thermometers and barometers. Bromine, not a metal, is the only non-metal that is liquid at room temperature.",
        topic: "Elements and their properties",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The chemical bond in sodium chloride (NaCl) is:",
        options: ["covalent", "metallic", "ionic", "hydrogen"],
        answer: 2,
        explanation: "Sodium donates one electron to chlorine, forming Na⁺ and Cl⁻; the electrostatic attraction between these oppositely charged ions is an ionic bond. Covalent bonds involve shared electrons, as in water, while metallic bonding involves delocalised electrons.",
        topic: "Chemical bonding",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The oxidation state of sulfur in H₂SO₄ is:",
        options: ["+4", "+2", "−2", "+6"],
        answer: 3,
        explanation: "Let sulfur's oxidation state be x: 2(+1) + x + 4(−2) = 0, so 2 + x − 8 = 0 and x = +6. Hydrogen is usually +1 and oxygen −2 in compounds, and the states must sum to the overall charge, zero here.",
        topic: "Oxidation states",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The number of moles in 36 g of water (M = 18 g/mol) is:",
        options: ["0.5 mol", "36 mol", "18 mol", "2 mol"],
        answer: 3,
        explanation: "Number of moles = mass ÷ molar mass = 36 g ÷ 18 g/mol = 2 mol. Checking the units confirms the operation: g ÷ (g/mol) gives mol. Dividing the other way round would give the nonsensical unit mol/g.",
        topic: "The mole — calculations",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "In the reaction Zn + Cu²⁺ → Zn²⁺ + Cu, the reducing agent is:",
        options: ["Zn", "Cu²⁺", "Zn²⁺", "Cu"],
        answer: 0,
        explanation: "Zinc loses electrons (0 → +2) and is therefore oxidised. The species that is oxidised is the reducing agent, because the electrons it loses reduce the other species. Hence Zn is the reducing agent and Cu²⁺ is the oxidising agent — students often name the wrong one by mixing up these roles.",
        topic: "Redox — oxidising and reducing agents",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "What volume of 2 M HCl must be diluted with water to prepare 500 mL of 0.1 M HCl?",
        options: ["5 mL", "100 mL", "50 mL", "25 mL"],
        answer: 3,
        explanation: "Dilution conserves moles of solute, so M₁V₁ = M₂V₂: (2 M)V₁ = (0.1 M)(500 mL), giving V₁ = 50/2 = 25 mL. Volumes can remain in millilitres because they appear on both sides of the equation; the only change is the added water.",
        topic: "Solutions — dilution",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "The IUPAC name of CH₃CH₂CH₂OH is:",
        options: ["propan-2-ol", "ethanol", "butan-1-ol", "propan-1-ol"],
        answer: 3,
        explanation: "The chain has three carbon atoms, so the parent is propane, and the −OH group is attached to the first carbon, giving propan-1-ol. Propan-2-ol would be CH₃CH(OH)CH₃ with the hydroxyl on the middle carbon. Always number from the end nearest the functional group.",
        topic: "Organic chemistry — nomenclature",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  biology: {
    label: "Biology",
    focus: "Original practice bank — cells, organ systems, genetics and hormones",
    questions: [
      {
        q: "The products of photosynthesis are:",
        options: ["CO₂ and water", "glucose and oxygen", "oxygen and nitrogen", "glucose and CO₂"],
        answer: 1,
        explanation: "Photosynthesis is summarised as 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂, using light energy captured by chlorophyll. Carbon dioxide and water are the raw materials; glucose and oxygen are the products. Confusing inputs with outputs is the main trap here.",
        topic: "Photosynthesis",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which organelle is known as the 'powerhouse of the cell'?",
        options: ["Nucleus", "Ribosome", "Mitochondrion", "Golgi apparatus"],
        answer: 2,
        explanation: "Mitochondria produce most of the cell's ATP by aerobic respiration, hence the nickname 'powerhouse'. The nucleus stores genetic material, ribosomes synthesise proteins, and the Golgi apparatus modifies and packages materials for transport.",
        topic: "Cell organelles",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The functional unit of the kidney that filters blood is the:",
        options: ["neuron", "nephron", "alveolus", "villus"],
        answer: 1,
        explanation: "Each kidney contains roughly a million nephrons, which filter blood plasma and form urine. Alveoli are the gas-exchange units of the lungs, villi increase absorption in the small intestine, and neurons are nerve cells.",
        topic: "Human physiology — excretion",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The movement of water across a semi-permeable membrane from a dilute to a more concentrated solution is:",
        options: ["osmosis", "diffusion", "active transport", "photosynthesis"],
        answer: 0,
        explanation: "Osmosis is specifically the diffusion of water through a partially permeable membrane, from a region of low solute concentration to one of higher solute concentration. Diffusion refers to the net movement of any particles down a concentration gradient, so it is too general an answer here.",
        topic: "Cell transport",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which blood cells are responsible for carrying oxygen in humans?",
        options: ["White blood cells", "Platelets", "Red blood cells", "Plasma cells"],
        answer: 2,
        explanation: "Red blood cells contain haemoglobin, the iron-containing protein that binds oxygen in the lungs and releases it in tissues. White blood cells defend against infection, platelets help blood clot, and plasma is the liquid medium rather than a cell type.",
        topic: "Human physiology — blood",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Green plants that make their own food through photosynthesis are called:",
        options: ["heterotrophs", "autotrophs", "decomposers", "parasites"],
        answer: 1,
        explanation: "Autotrophs ('self-feeders') manufacture their own organic food from inorganic materials, usually using light energy. Heterotrophs must consume other organisms; decomposers break down dead matter and parasites live on or in a host.",
        topic: "Nutrition",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The part of the human eye that controls the amount of light entering is the:",
        options: ["retina", "cornea", "pupil", "optic nerve"],
        answer: 2,
        explanation: "The pupil is the opening whose diameter is adjusted by the iris muscles: it constricts in bright light and dilates in dim light. The retina contains light-sensitive cells, the cornea helps focus light, and the optic nerve carries impulses to the brain.",
        topic: "Human physiology — sense organs",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The cell formed by the fusion of a sperm and an egg cell is called a:",
        options: ["gamete", "zygote", "embryo", "spore"],
        answer: 1,
        explanation: "Fertilisation fuses the two haploid gametes to form a diploid zygote, which then divides to become an embryo. Gametes are the sex cells themselves, and spores are reproductive cells of plants, fungi and some protoctists.",
        topic: "Reproduction",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Photosynthesis in plant cells takes place mainly in the:",
        options: ["chloroplasts", "mitochondria", "nucleus", "vacuoles"],
        answer: 0,
        explanation: "Chloroplasts contain the green pigment chlorophyll, which absorbs the light energy used to build glucose. Mitochondria carry out respiration instead — mixing up these two organelles is one of the most common biology errors.",
        topic: "Cell organelles",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The largest organ of the human body is the:",
        options: ["skin", "liver", "brain", "heart"],
        answer: 0,
        explanation: "The skin is the largest organ by both surface area and mass, forming a barrier against pathogens and helping regulate body temperature. The liver is the largest internal organ, which is why it is a tempting distractor.",
        topic: "Human anatomy",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The molecule that carries genetic information in most living organisms is:",
        options: ["protein", "RNA only", "DNA", "ATP"],
        answer: 2,
        explanation: "DNA (deoxyribonucleic acid) stores hereditary instructions in genes. RNA transmits and helps express that information, proteins carry out most cell functions, and ATP is the immediate energy currency — none of them is the main long-term genetic store.",
        topic: "Genetics — genetic material",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The male sex hormone responsible for the development of male secondary sexual characteristics is:",
        options: ["oestrogen", "thyroxine", "insulin", "testosterone"],
        answer: 3,
        explanation: "Testosterone is produced mainly by the testes and drives the changes of male puberty, such as deepening of the voice and growth of facial hair. Oestrogen is the principal female hormone, insulin regulates blood glucose, and thyroxine controls metabolic rate.",
        topic: "Hormones",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "In humans, the process of breathing out is called:",
        options: ["inhalation", "digestion", "respiration only", "exhalation"],
        answer: 3,
        explanation: "Exhalation is breathing out, expelling air rich in carbon dioxide; inhalation is breathing in. Respiration is the broader cellular process in which glucose is broken down to release energy, so it is not a synonym for breathing out.",
        topic: "Human physiology — breathing",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Which part of the brain co-ordinates balance and fine movement?",
        options: ["cerebrum", "hypothalamus", "medulla oblongata", "cerebellum"],
        answer: 3,
        explanation: "The cerebellum fine-tunes posture, balance and co-ordinated movement. The cerebrum handles conscious thought and voluntary action, the medulla controls vital involuntary functions such as breathing and heart rate, and the hypothalamus regulates homeostasis such as temperature.",
        topic: "Human physiology — nervous system",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Two heterozygous tall pea plants (Tt × Tt) are crossed, where T is dominant for tallness. What proportion of the offspring will be tall?",
        options: ["25%", "50%", "75%", "100%"],
        answer: 2,
        explanation: "A Punnett square gives TT, Tt, Tt and tt. Since T is dominant, three of the four genotypes (TT and both Tt) are tall and only tt is short, so 75% are tall. The genotypic ratio is 1 : 2 : 1 but the phenotypic ratio is 3 : 1 — mixing these up is the common error.",
        topic: "Genetics — inheritance",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A person with blood group O can safely receive blood from which group(s)?",
        options: ["O only", "A and O", "B and O", "AB only"],
        answer: 0,
        explanation: "Group O red blood cells carry neither A nor B antigens, so people with group O have antibodies against both A and B. They can therefore receive only group O blood. (They are universal donors, but that is a different fact from being a recipient.)",
        topic: "Human physiology — blood groups",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Which hormone lowers blood glucose by promoting its uptake into cells and its storage as glycogen?",
        options: ["glucagon", "thyroxine", "adrenaline", "insulin"],
        answer: 3,
        explanation: "Insulin, secreted by the pancreas, lowers blood glucose by increasing uptake into cells and conversion of glucose to glycogen in the liver and muscles. Glucagon has the opposite effect, raising glucose by breaking down glycogen; adrenaline also raises glucose during 'fight or flight'.",
        topic: "Hormones — glucose regulation",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  economics: {
    label: "Economics",
    focus: "Original practice bank — demand, markets, national income and policy",
    questions: [
      {
        q: "Opportunity cost is best defined as:",
        options: ["the money spent on a product", "the value of the next best alternative forgone", "the total cost of production", "the price paid in a market"],
        answer: 1,
        explanation: "Opportunity cost is what you give up when you choose one option over the next best alternative. It is not the money paid — it is the value of the foregone option. This idea follows directly from scarcity and choice, the starting point of economics.",
        topic: "Basic concepts — scarcity and choice",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "When the price of a good falls, ceteris paribus, the quantity demanded generally:",
        options: ["decreases", "increases", "stays the same", "becomes zero"],
        answer: 1,
        explanation: "The law of demand states that price and quantity demanded move in opposite directions, other things equal. This is a movement along the demand curve, not a shift of it. 'Ceteris paribus' means that all other influences on demand are held constant.",
        topic: "Demand",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Inflation refers to:",
        options: ["a rise in the general price level of goods and services", "an increase in employment", "a fall in interest rates", "a surplus in the government budget"],
        answer: 0,
        explanation: "Inflation is a sustained rise in the general price level, which reduces the purchasing power of money. It is an average across the economy, not a rise in one price. A fall in interest rates might be a policy response, not the definition.",
        topic: "Money and inflation",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The central bank of Ethiopia is:",
        options: ["Commercial Bank of Ethiopia", "National Bank of Ethiopia", "Development Bank of Ethiopia", "Oromia Bank"],
        answer: 1,
        explanation: "The National Bank of Ethiopia is the central bank: it issues currency, conducts monetary policy and supervises banks. The Commercial Bank of Ethiopia and Oromia Bank are commercial banks, while the Development Bank is a state development finance institution.",
        topic: "Banking",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Gross Domestic Product (GDP) measures:",
        options: ["the total population of a country", "the total value of goods and services produced within a country", "the country's total exports only", "government revenue"],
        answer: 1,
        explanation: "GDP is the market value of all final goods and services produced within a country's borders during a given period. 'Final' avoids double-counting intermediate goods, and 'within a country' distinguishes it from GNP, which is based on nationality.",
        topic: "National income",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A market structure with a single seller of a product with no close substitutes is called a:",
        options: ["perfect competition", "oligopoly", "monopoly", "monopolistic competition"],
        answer: 2,
        explanation: "A monopoly has one seller, no close substitutes and high barriers to entry. Oligopoly has a few sellers, monopolistic competition has many firms with differentiated products, and perfect competition has many sellers of an identical product.",
        topic: "Market structures",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "'Demand' in economics refers to:",
        options: ["the desire and ability to buy a good at various prices", "the amount sellers want to sell", "the total production of a country", "government spending plans"],
        answer: 0,
        explanation: "Demand requires both willingness and the ability to pay, and it is expressed as a schedule of quantities at different prices. A mere want without purchasing power is not effective demand; the amount sellers wish to sell is supply.",
        topic: "Demand",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If a country's exports exceed its imports, its balance of trade is in:",
        options: ["deficit", "equilibrium", "surplus", "recession"],
        answer: 2,
        explanation: "Exports greater than imports give a trade surplus, meaning the country earns more from trade than it spends abroad. Imports greater than exports give a deficit, and a recession is a general downturn in economic activity, not a trade balance.",
        topic: "International trade",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A government budget deficit occurs when:",
        options: ["government spending exceeds revenue", "revenue exceeds spending", "exports exceed imports", "taxes are abolished"],
        answer: 0,
        explanation: "A deficit means spending is greater than revenue, so the government must borrow to cover the gap. The opposite case, revenue above spending, is a surplus. Borrowing to finance a deficit adds to public debt.",
        topic: "Public finance",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "In economics, 'utility' means:",
        options: ["the usefulness or satisfaction a consumer gets from a good", "the cost of producing goods", "the total national income", "government tax revenue"],
        answer: 0,
        explanation: "Utility is the satisfaction or benefit a consumer derives from consuming a good or service. It is a subjective concept measured in 'utils' in simple models, and the assumption of utility maximisation underlies much of consumer theory.",
        topic: "Consumer behaviour",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "When the price of a substitute good rises, the demand for the original good will:",
        options: ["decrease", "stay unchanged", "increase", "become zero"],
        answer: 2,
        explanation: "Substitutes satisfy similar needs, so if the price of one rises, consumers switch towards the other and demand for it increases. This is a shift of the whole demand curve, unlike a change in the good's own price, which causes movement along the curve.",
        topic: "Demand — determinants",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If the price elasticity of demand for a good is greater than 1, demand is described as:",
        options: ["inelastic", "unitary", "elastic", "perfectly inelastic"],
        answer: 2,
        explanation: "Elasticity greater than 1 means the percentage change in quantity demanded exceeds the percentage change in price, so demand is elastic. Less than 1 is inelastic, exactly 1 is unitary elasticity, and zero would be perfectly inelastic.",
        topic: "Elasticity",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A firm's total cost at an output of 10 units is Birr 200, and its fixed cost is Birr 50. Its average variable cost is:",
        options: ["Birr 5", "Birr 25", "Birr 20", "Birr 15"],
        answer: 3,
        explanation: "Variable cost = total cost − fixed cost = 200 − 50 = Birr 150. Average variable cost = 150 ÷ 10 = Birr 15. Dividing total cost by output (20) would give average total cost, which includes the fixed cost per unit.",
        topic: "Costs of production",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "If a country's currency depreciates, its exports are likely to become:",
        options: ["more expensive for foreign buyers", "impossible to sell", "unchanged in foreign markets", "cheaper for foreign buyers"],
        answer: 3,
        explanation: "A depreciation reduces the foreign-currency price of a country's exports, making them more competitive abroad and likely increasing export demand. Imports become more expensive for domestic buyers, which is the other half of the effect.",
        topic: "Exchange rates",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A good for which demand falls when consumers' income rises is called a:",
        options: ["normal good", "public good", "luxury good", "inferior good"],
        answer: 3,
        explanation: "An inferior good has a negative income elasticity of demand: as income rises, buyers switch to better alternatives and demand falls. Normal goods see demand rise with income, and luxuries rise more than proportionally. 'Public good' is a category about non-excludability and non-rivalry, not income.",
        topic: "Elasticity — income",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "In a command (planned) economy, resource allocation is determined mainly by:",
        options: ["consumer spending", "random choice", "international markets", "central government planning"],
        answer: 3,
        explanation: "In a command economy the government or central planning authority decides what, how and for whom to produce. In a market economy those decisions come from price signals generated by consumers and producers; most real economies are mixed.",
        topic: "Economic systems",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  geography: {
    label: "Geography",
    focus: "Original practice bank — maps, tectonics, rivers and climate",
    questions: [
      {
        q: "The capital city of Ethiopia is:",
        options: ["Dire Dawa", "Mekelle", "Addis Ababa", "Bahir Dar"],
        answer: 2,
        explanation: "Addis Ababa is the capital and largest city of Ethiopia and hosts the headquarters of the African Union. Dire Dawa and Addis Ababa are chartered cities, while Mekelle and Bahir Dar are regional capitals.",
        topic: "Ethiopia — general",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The longest river in Africa is the:",
        options: ["Niger River", "Congo River", "Nile River", "Zambezi River"],
        answer: 2,
        explanation: "The Nile is traditionally regarded as Africa's longest river, about 6,650 km, flowing north through Sudan and Egypt. Its Blue Nile branch rises in the Ethiopian Highlands. The Congo is second in length but first in discharge.",
        topic: "World rivers",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The equator is an imaginary line that:",
        options: ["divides Earth into Northern and Southern hemispheres", "divides Earth into Eastern and Western hemispheres", "marks the North Pole", "indicates the Prime Meridian"],
        answer: 0,
        explanation: "The equator is 0° latitude and divides the globe into the Northern and Southern hemispheres. The Prime Meridian, at 0° longitude, divides the Eastern and Western hemispheres. Latitude circles run east–west, longitude lines run north–south.",
        topic: "Coordinates and hemispheres",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "On a map with scale 1 : 50,000, one centimetre represents:",
        options: ["50 metres", "500 metres", "5 kilometres", "50 kilometres"],
        answer: 1,
        explanation: "A scale of 1 : 50,000 means 1 cm on the map equals 50,000 cm on the ground. Converting: 50,000 cm = 500 m = 0.5 km. Failing to convert centimetres into metres is the standard trap in scale questions.",
        topic: "Map work — scale",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The wearing away and removal of rock and soil by wind, water or ice is called:",
        options: ["weathering", "erosion", "deposition", "weather forecast"],
        answer: 1,
        explanation: "Erosion is the transport of weathered material by agents such as running water, wind and ice. Weathering is the breaking down of rock in place, while deposition is the laying down of the material once the transporting agent loses energy.",
        topic: "Geomorphology",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which of the following is NOT a fossil fuel?",
        options: ["Coal", "Petroleum", "Natural gas", "Solar energy"],
        answer: 3,
        explanation: "Coal, petroleum and natural gas formed from the remains of ancient organisms over millions of years, so they are fossil fuels and non-renewable. Solar energy is renewed daily and does not involve buried organic matter.",
        topic: "Energy resources",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A large-scale map such as 1 : 10,000, compared with a small-scale map such as 1 : 1,000,000:",
        options: ["covers a larger area with less detail", "covers a smaller area with more detail", "shows the whole world", "has no grid lines"],
        answer: 1,
        explanation: "Scale describes the size of the representative fraction: 1/10,000 is larger than 1/1,000,000. A large-scale map therefore shows a small area with great detail, while a small-scale map shows a wide area with less detail. Students often reverse the two.",
        topic: "Map work — scale",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Mid-ocean ridges such as the Mid-Atlantic Ridge form at plate boundaries where plates:",
        options: ["collide", "slide past each other", "move apart", "subduct under continents"],
        answer: 2,
        explanation: "At divergent boundaries plates move apart, allowing magma to rise and create new ocean floor, which builds a mid-ocean ridge. Convergent boundaries produce trenches and fold mountains, while transform boundaries produce earthquakes.",
        topic: "Plate tectonics",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The Blue Nile, a major tributary of the Nile, rises near:",
        options: ["Lake Victoria", "Lake Tana", "Lake Turkana", "the Rift Valley lakes"],
        answer: 1,
        explanation: "The Blue Nile originates from Lake Tana in the Ethiopian Highlands and supplies most of the Nile's flood water in the rainy season. The White Nile rises near Lake Victoria in East Africa. Linking each river to its source lake is a common exam requirement.",
        topic: "Ethiopia — rivers and lakes",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Weather differs from climate in that weather describes:",
        options: ["short-term atmospheric conditions", "long-term average conditions", "global temperature trends only", "seasonal rainfall only"],
        answer: 0,
        explanation: "Weather is the day-to-day state of the atmosphere — today's rain or sunshine. Climate is the average of such conditions over a long period, conventionally about 30 years. The distinction is timescale, not location.",
        topic: "Weather and climate",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The Great Rift Valley in Ethiopia is primarily associated with:",
        options: ["volcanic activity and tectonic plate movement", "glacial erosion only", "river deposition only", "tropical rainforest climate"],
        answer: 0,
        explanation: "The East African Rift is a divergent plate boundary where the African plate is splitting apart. It produces volcanoes such as Erta Ale, deep rift lakes and steep escarpments. Glaciation is not the cause in this tropical region.",
        topic: "Plate tectonics — East African Rift",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Which Ethiopian region contains the Danakil Depression, one of the lowest and hottest places on Earth?",
        options: ["Amhara", "Oromia", "Afar", "Somali"],
        answer: 2,
        explanation: "The Danakil Depression lies in the Afar region in the north-east, at the junction of three tectonic rifts. It is far below sea level and contains active volcanoes and salt flats such as Dallol.",
        topic: "Ethiopia — regions and landforms",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If local time at 30°E is 10:00, what is the local time at 15°W?",
        options: ["07:00", "08:00", "11:00", "13:00"],
        answer: 0,
        explanation: "The longitude difference is 30° + 15° = 45°. Earth turns 15° per hour, so the time difference is 45 ÷ 15 = 3 hours. The western location is earlier, so subtract three hours from 10:00 to get 07:00.",
        topic: "Map work — time and longitude",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "On a topographic map, contour lines that are very close together indicate:",
        options: ["a gentle slope", "a permanent lake", "a flat plain", "a steep slope"],
        answer: 3,
        explanation: "Contours join points of equal height. When they are close together, height changes rapidly over a short horizontal distance, which means a steep slope. Widely spaced contours indicate a gentle slope.",
        topic: "Map work — contours",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "The deepest ocean trenches are formed at which type of plate boundary?",
        options: ["divergent", "transform", "passive margin", "convergent (subduction)"],
        answer: 3,
        explanation: "At a convergent boundary where a dense oceanic plate subducts beneath another plate, the sinking slab creates a deep trench, often with a volcanic arc nearby. Divergent boundaries create ridges, and transform boundaries create faults rather than trenches.",
        topic: "Plate tectonics",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "The greenhouse effect is mainly caused by:",
        options: ["oxygen reflecting sunlight", "the Earth's magnetic field", "clouds blocking all sunlight", "greenhouse gases absorbing outgoing long-wave radiation"],
        answer: 3,
        explanation: "Gases such as carbon dioxide, methane and water vapour allow short-wave solar radiation in but absorb the longer-wave radiation emitted by the Earth's surface, re-radiating some of it downwards. This natural process warms the surface; adding more of these gases intensifies it.",
        topic: "Atmosphere and climate change",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  civics: {
    label: "Civics & Government",
    focus: "Original practice bank — constitution, federalism, rights and democracy",
    questions: [
      {
        q: "The supreme law of Ethiopia is the:",
        options: ["Civil Code", "Penal Code", "Constitution", "Electoral law"],
        answer: 2,
        explanation: "The Constitution is the supreme law of the land: all other laws and government actions must conform to it. The Civil Code and Penal Code are ordinary statutes passed under the constitution, not above it.",
        topic: "The Constitution",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Ethiopia's current constitution came into force in:",
        options: ["1974", "1991", "1995", "2005"],
        answer: 2,
        explanation: "The Constitution of the Federal Democratic Republic of Ethiopia was adopted on 8 December 1994 and came into force on 21 August 1995, establishing a federal parliamentary republic. 1974 marks the Derg takeover and 1991 the end of Derg rule.",
        topic: "The Constitution",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Members of the House of Peoples' Representatives are:",
        options: ["appointed by the president", "elected by the people", "selected by regional councils", "chosen by the military"],
        answer: 1,
        explanation: "The House of Peoples' Representatives is the lower house of Parliament and its members are directly elected by the people. The House of Federation is the upper house and represents the regional states and peoples.",
        topic: "Legislature",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A federal system of government means power is divided between:",
        options: ["the president and the prime minister", "the central government and regional states", "the military and the police", "the church and the state"],
        answer: 1,
        explanation: "Federalism divides constitutional powers between a central government and constituent regional states, with each having authority over specified matters. It is designed to accommodate diversity while maintaining a union.",
        topic: "Federalism",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The United Nations (UN) was founded in:",
        options: ["1919", "1960", "1950", "1945"],
        answer: 3,
        explanation: "The UN was established in 1945 after the Second World War to promote peace, security and co-operation. Its predecessor, the League of Nations, was created in 1919 after the First World War and proved ineffective.",
        topic: "International organisations",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Fundamental rights in a democratic constitution include:",
        options: ["freedom of speech and religion", "only the right to vote", "the right to own property exclusively", "no rights for minorities"],
        answer: 0,
        explanation: "Fundamental rights protect basic liberties such as freedom of speech, religion and assembly, and equality before the law. They apply to individuals and minorities, not only to a privileged group or to voting alone.",
        topic: "Rights and freedoms",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "FDRE stands for:",
        options: ["Federal Democratic Republic of Ethiopia", "Free Democratic Regional Ethiopia", "Federal Development Rural Ethiopia", "Free Democratic Republic of Egypt"],
        answer: 0,
        explanation: "FDRE is the official abbreviation of the Federal Democratic Republic of Ethiopia, the state established under the 1995 constitution. The other options rearrange the same words into meaningless phrases.",
        topic: "The Constitution",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The separation of powers divides authority among:",
        options: ["president, prime minister and king", "executive, legislative and judicial branches", "federal, regional and local governments", "police, army and militia"],
        answer: 1,
        explanation: "Separation of powers assigns law-making to the legislature, law-enforcement to the executive and interpretation of laws to the judiciary. The arrangement is a safeguard against concentration of power; federal/regional division is federalism, a different concept.",
        topic: "Branches of government",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Universal suffrage means:",
        options: ["only men can vote", "only educated citizens can vote", "all adult citizens have the right to vote", "voting is compulsory"],
        answer: 2,
        explanation: "Universal suffrage gives every adult citizen the right to vote, regardless of gender, wealth or education. It does not mean that voting is compulsory — citizens have the right, not necessarily the duty, to cast a ballot.",
        topic: "Democratic processes",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A constitution primarily serves to:",
        options: ["raise taxes", "control the exchange rate", "appoint regional presidents", "limit government power and protect citizens' rights"],
        answer: 3,
        explanation: "A constitution sets the framework of government, defines the powers of its institutions and protects individual rights. In doing so it places limits on rulers; taxation and exchange-rate policy are ordinary government functions, not the purpose of a constitution.",
        topic: "The Constitution",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Ethiopia is currently divided into how many regional states?",
        options: ["9", "10", "11", "12"],
        answer: 3,
        explanation: "Ethiopia currently has 12 regional states: Tigray, Afar, Amhara, Oromia, Somali, Benishangul-Gumuz, Gambela, Harari, Sidama, South West Ethiopia Peoples' Region, South Ethiopia and Central Ethiopia. There are also two chartered cities, Addis Ababa and Dire Dawa. Older answer keys often say nine because Sidama, South West Ethiopia, South Ethiopia and Central Ethiopia were created after 2019.",
        topic: "Federalism",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The highest court in Ethiopia's federal judiciary is the:",
        options: ["Federal Supreme Court", "High Court", "House of Federation", "National Election Board"],
        answer: 0,
        explanation: "The Federal Supreme Court is the highest court in the federal judicial system. The House of Federation is a legislative chamber with specific constitutional powers, including interpreting the constitution, and is not a court of general appeal.",
        topic: "Judiciary",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The principle of the rule of law means that:",
        options: ["the president may rule by decree", "only judges must obey the law", "government and citizens are accountable to laws that are fairly applied", "laws apply only to ordinary citizens"],
        answer: 2,
        explanation: "Under the rule of law, no person or institution is above the law: power is exercised according to published rules that are applied impartially, including to those who govern. It is the opposite of arbitrary rule by decree.",
        topic: "Constitutional principles",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "The primary purpose of elections in a democracy is to:",
        options: ["choose representatives and hold government accountable", "appoint judges without review", "increase the size of the civil service", "remove all political parties"],
        answer: 0,
        explanation: "Elections select representatives and give citizens a peaceful means of judging the government and changing it. They are a mechanism of accountability and participation, not a way to appoint judges or expand the bureaucracy.",
        topic: "Democratic processes",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Judicial independence means that:",
        options: ["there is only one court in the country", "judges are elected by parliament each year", "courts report to the executive", "courts decide cases without improper interference from other branches"],
        answer: 3,
        explanation: "Judicial independence requires that courts decide cases on the law and evidence without pressure from the executive or legislature. It protects fair trials and the enforcement of constitutional limits on government power.",
        topic: "Judiciary",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "Which federal body represents the nations, nationalities and peoples of Ethiopia and has the power to interpret the Constitution?",
        options: ["House of Peoples' Representatives", "House of Federation", "Council of Ministers", "Federal Supreme Court"],
        answer: 1,
        explanation: "The House of Federation is the upper house of Ethiopia's federal parliament. It represents the nations, nationalities and peoples through representatives of the regional states and is empowered by the Constitution to interpret it. The House of Peoples' Representatives is the lower house that passes federal legislation, the Council of Ministers forms the executive, and the Federal Supreme Court is the highest court of appeal.",
        topic: "Legislature",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The African Union (AU), which replaced the Organisation of African Unity in 2002, has its headquarters in:",
        options: ["Addis Ababa, Ethiopia", "Nairobi, Kenya", "Cairo, Egypt", "Abuja, Nigeria"],
        answer: 0,
        explanation: "The African Union is headquartered in Addis Ababa, Ethiopia. It was launched in 2002 in Durban, South Africa, to replace the Organisation of African Unity (founded in 1963 in Addis Ababa), with the aim of promoting unity, peace, security and economic integration across the continent.",
        topic: "International organisations",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The Universal Declaration of Human Rights (UDHR) was adopted by the United Nations in:",
        options: ["1945", "1989", "1948", "1966"],
        answer: 2,
        explanation: "The UN General Assembly adopted the Universal Declaration of Human Rights on 10 December 1948. It sets out basic civil, political, economic, social and cultural rights and is the foundation of modern human-rights law. The UN itself was founded in 1945, and the two main human-rights covenants followed in 1966.",
        topic: "Rights and freedoms",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Sustainable development is best defined as development that:",
        options: ["halts all industrial production to conserve natural resources", "maximises economic growth regardless of environmental damage", "protects national parks while ignoring the needs of local communities", "meets present needs without compromising the ability of future generations to meet their own needs"],
        answer: 3,
        explanation: "The widely used definition comes from the 1987 Brundtland Report, Our Common Future: sustainable development meets the needs of the present without compromising the ability of future generations to meet their own needs. It balances economic, social and environmental goals; it does not mean zero growth or protecting nature while ignoring people.",
        topic: "Sustainable development",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Which of the following is an example of a civic responsibility that accompanies citizens' rights?",
        options: ["avoiding community meetings and public debate", "obeying the law and paying taxes", "leaving all public decisions to government officials", "choosing a career only to become wealthy"],
        answer: 1,
        explanation: "In a democracy, rights and responsibilities are linked. Citizens have rights such as voting, expression and education, and they also have responsibilities such as obeying the law, paying taxes, respecting the rights of others and taking part in community affairs. Democratic participation does not end at election day or belong only to officials.",
        topic: "Rights and responsibilities",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "A public official who demands a bribe to provide a service that is his or her duty is committing:",
        options: ["civic participation", "accountability", "transparency", "corruption"],
        answer: 3,
        explanation: "Corruption is the abuse of entrusted public power or office for private gain, including bribery, embezzlement and nepotism. Asking for a bribe breaks the rule of law and undermines trust in public institutions. Accountability, transparency and civic participation are principles and practices that help prevent corruption.",
        topic: "Accountability and integrity",
        difficulty: "Foundation",
        source: "practice"
      }
    ]
  },

  aptitude: {
    label: "Scholastic Aptitude Test",
    focus: "Original practice bank — sequences, analogies, coding and reasoning",
    questions: [
      {
        q: "What number comes next in the series 2, 6, 12, 20, 30, …?",
        options: ["40", "42", "44", "36"],
        answer: 1,
        explanation: "The differences grow by two each time: +4, +6, +8, +10, so the next difference is +12 and the next term is 30 + 12 = 42. Equivalently the nth term is n² + n, and 6² + 6 = 42.",
        topic: "Number series",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Book is to Reading as Fork is to:",
        options: ["Writing", "Eating", "Kitchen", "Cooking"],
        answer: 1,
        explanation: "A book is an instrument used for reading; a fork is an instrument used for eating. The relationship is tool to function. 'Kitchen' is a place, not a function, so it does not match the pattern.",
        topic: "Analogies",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which word does NOT belong with the others?",
        options: ["Triangle", "Square", "Circle", "Rectangle"],
        answer: 2,
        explanation: "A circle is bounded by a single curved line and has no straight sides or angles; the other three are polygons made of straight line segments. Odd-one-out items test whether you can identify the shared category.",
        topic: "Odd one out",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "What is the next number: 1, 1, 2, 3, 5, 8, …?",
        options: ["11", "12", "13", "15"],
        answer: 2,
        explanation: "This is the Fibonacci sequence, in which each term is the sum of the previous two: 5 + 8 = 13. Recognising well-known sequences saves time; adding consecutive terms, rather than guessing a constant difference, is the key.",
        topic: "Number series",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "20% of 80 is:",
        options: ["12", "14", "16", "18"],
        answer: 2,
        explanation: "20% = 0.20, and 0.20 × 80 = 16. Alternatively, 10% of 80 is 8, so 20% is 16. Expressing the percentage as a fraction or decimal before multiplying avoids the common error of dividing by 20 instead.",
        topic: "Percentages",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "If all roses are flowers and some flowers fade quickly, which statement must be true?",
        options: ["All roses fade quickly", "Some roses may fade quickly", "No roses fade quickly", "All flowers are roses"],
        answer: 1,
        explanation: "From 'some flowers fade quickly' we cannot conclude that any particular subset, such as roses, does or does not fade. The only safe statement is that it is possible that some roses fade quickly. Logical-reasoning items reward caution over plausible-sounding certainty.",
        topic: "Logical deduction",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A train travels 60 km in 45 minutes. At the same speed, how far will it travel in 2 hours?",
        options: ["120 km", "140 km", "160 km", "180 km"],
        answer: 2,
        explanation: "Convert 45 minutes to 0.75 hours: speed = 60 ÷ 0.75 = 80 km/h. In 2 hours it covers 80 × 2 = 160 km. Forgetting to convert minutes to hours produces 120 km, the most common wrong answer.",
        topic: "Work and rate problems",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If 3 workers can build a wall in 12 days, how long will it take 4 workers at the same rate?",
        options: ["8 days", "9 days", "16 days", "6 days"],
        answer: 1,
        explanation: "The total work is 3 × 12 = 36 worker-days. With 4 workers the time is 36 ÷ 4 = 9 days. The product of workers and days stays constant; more workers means fewer days.",
        topic: "Work and rate problems",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Complete the analogy: Doctor : Hospital :: Teacher : ?",
        options: ["School", "Student", "Classroom", "Book"],
        answer: 0,
        explanation: "A doctor typically works in a hospital; a teacher typically works in a school. The relationship is person to usual place of work. A classroom is a room within the workplace and is too narrow an analogue for 'hospital'.",
        topic: "Analogies",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If CAT is coded as DBU by shifting each letter one step forward, how is DOG coded?",
        options: ["EPH", "DPI", "ENH", "FOH"],
        answer: 0,
        explanation: "Shift each letter one place forward in the alphabet: D → E, O → P, G → H, giving EPH. Write the letters out and transform them one at a time rather than trying to do the whole word mentally.",
        topic: "Coding and decoding",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "A man facing north turns 90° clockwise and then 180° anticlockwise. He now faces:",
        options: ["North", "South", "East", "West"],
        answer: 3,
        explanation: "Starting north, a 90° clockwise turn points him east. A 180° turn in either direction reverses his facing, so the opposite of east is west. Drawing a compass rose helps avoid mixing clockwise and anticlockwise.",
        topic: "Direction sense",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Complete the series: 3, 6, 12, 24, …",
        options: ["30", "36", "42", "48"],
        answer: 3,
        explanation: "Each term is double the previous one, so the next term is 24 × 2 = 48. A geometric sequence multiplies by a constant ratio, whereas an arithmetic sequence adds a constant difference.",
        topic: "Number series",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Which number is the odd one out: 11, 13, 15, 17?",
        options: ["11", "13", "17", "15"],
        answer: 3,
        explanation: "15 is not prime because 15 = 3 × 5, while 11, 13 and 17 each have exactly two factors, 1 and themselves. Testing divisibility by small primes is the quickest route in number-based odd-one-out items.",
        topic: "Odd one out",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "If 5 machines make 10 widgets in 2 hours, how many widgets will 8 machines make in 3 hours at the same rate?",
        options: ["12", "18", "30", "24"],
        answer: 3,
        explanation: "Five machines make 10 widgets in 2 hours, so their combined rate is 5 widgets per hour and one machine makes 1 widget per hour. Eight machines then produce 8 × 1 × 3 = 24 widgets in 3 hours. Find the per-unit rate first.",
        topic: "Work and rate problems",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "If FLOWER is coded as EKNVDQ by shifting each letter one step back, how is GARDEN written in the same code?",
        options: ["FZQCDM", "HBSEFO", "FZQDFM", "GYQCDM"],
        answer: 0,
        explanation: "Shift each letter one place backward: G → F, A → Z (wrapping past A), R → Q, D → C, E → D, N → M, giving FZQCDM. The wrap-around from A to Z is the trap that catches students who stop at A.",
        topic: "Coding and decoding",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "A bat and a ball cost Birr 110 together. The bat costs Birr 100 more than the ball. How much does the ball cost?",
        options: ["Birr 5", "Birr 10", "Birr 15", "Birr 20"],
        answer: 0,
        explanation: "Let the ball cost x birr, so the bat costs x + 100 and x + (x + 100) = 110. Then 2x = 10 and x = 5; the bat costs 105 birr, and 105 + 5 = 110. The intuitive answer '10' ignores that the difference, not the bat's price, is 100.",
        topic: "Word problems",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  },

  history: {
    label: "History",
    focus: "Original practice bank — Aksum, Adwa, occupation and revolution",
    questions: [
      {
        q: "The rock-hewn churches of Lalibela were built during the reign of:",
        options: ["King Solomon", "Emperor Menelik II", "King Lalibela", "Haile Selassie I"],
        answer: 2,
        explanation: "King Lalibela of the Zagwe dynasty, ruling in the late twelfth and early thirteenth centuries, is credited with the eleven monolithic churches carved from solid rock. They remain a UNESCO World Heritage site and a major pilgrimage centre.",
        topic: "Zagwe dynasty",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The Battle of Adwa in 1896 resulted in:",
        options: ["Italian colonisation of Ethiopia", "an Ethiopian victory that preserved independence", "British occupation of Addis Ababa", "the signing of the Treaty of Wuchale"],
        answer: 1,
        explanation: "Ethiopia defeated Italy at Adwa in 1896 under Emperor Menelik II, one of the very few decisive African victories over a colonial power. Italy subsequently recognised Ethiopian independence. The Treaty of Wuchale predated the battle, in 1889.",
        topic: "Menelik II and Adwa",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The obelisks and stelae of Axum are associated with the ancient kingdom of:",
        options: ["Aksum", "Gondar", "Shewa", "Tigray"],
        answer: 0,
        explanation: "The great stelae of Axum date from the Aksumite Empire, roughly the first to seventh centuries CE. Aksum was a major trading power that adopted Christianity around 330 CE under King Ezana and developed its own script and coinage.",
        topic: "Aksumite empire",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The Derg regime came to power in Ethiopia in:",
        options: ["1974", "1991", "1960", "1985"],
        answer: 0,
        explanation: "The Derg, a military committee, overthrew Emperor Haile Selassie in 1974 and ruled until 1991, when the EPRDF took power after a long civil war. 1960 refers to an earlier failed coup attempt, and 1991 marks the Derg's fall.",
        topic: "The 1974 revolution",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "Which civilisation developed the Ge'ez script, still used for Amharic and Tigrinya?",
        options: ["The Aksumite civilisation", "The Harappan civilisation", "The Phoenician civilisation", "The Ottoman civilisation"],
        answer: 0,
        explanation: "The Ge'ez script originated in the Aksumite Empire and later evolved into the Ethiopic writing system used for Amharic, Tigrinya and other Ethiopian languages. The other civilisations developed quite different scripts.",
        topic: "Aksumite empire",
        difficulty: "Foundation",
        source: "practice"
      },
      {
        q: "The Treaty of Wuchale (1889) is significant because it:",
        options: ["ended the Italian occupation", "became the basis of Italy's claim to a protectorate over Ethiopia", "created the modern borders of Eritrea", "established the Ethiopian constitution"],
        answer: 1,
        explanation: "Italy and Menelik II signed the treaty, but conflicting translations of the clause on foreign relations led Italy to claim Ethiopia had accepted a protectorate. The dispute contributed to the First Italo-Ethiopian War and the Battle of Adwa.",
        topic: "Menelik II and Adwa",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Emperor Menelik II is best known for:",
        options: ["founding the Derg regime", "defeating Italy at Adwa and expanding Ethiopia's borders", "building the rock-hewn churches of Lalibela", "ending the Italian occupation of 1936"],
        answer: 1,
        explanation: "Menelik II, who ruled from 1889 to 1913, modernised the empire, greatly expanded its territory to roughly its present size and won the decisive victory at Adwa in 1896. He did sign the Treaty of Wuchale, but Adwa and expansion define his reign.",
        topic: "Menelik II and Adwa",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The ancient kingdom of Aksum was a major trading centre linking the Mediterranean world with:",
        options: ["the Americas", "India and the Far East", "Scandinavia", "South America"],
        answer: 1,
        explanation: "Aksum traded ivory, gold and spices between the Roman and Byzantine world and India, and its coins have been found far beyond Ethiopia. Its Red Sea position made it one of the great commercial powers of antiquity.",
        topic: "Aksumite empire",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "During the Italian occupation of 1936–1941, Ethiopian resistance was led by:",
        options: ["Patriots (Arbegnoch) and Haile Selassie in exile", "the Derg", "Menelik II", "the Zagwe kings"],
        answer: 0,
        explanation: "After Italy's invasion, Haile Selassie went into exile and appealed to the League of Nations, while Ethiopian Patriots, known as Arbegnoch, waged a guerrilla campaign. British and Allied forces helped liberate the country in 1941.",
        topic: "Italian occupation",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The Ethiopian Student Movement of the 1960s and 1970s was significant because it:",
        options: ["brought Haile Selassie to power", "ended the Italian occupation", "challenged the feudal order and helped create the conditions for the 1974 revolution", "drafted the 1995 constitution"],
        answer: 2,
        explanation: "Student protests exposed the inequalities of the feudal system, radicalised a generation and contributed to the crisis that brought the Derg to power in 1974. The 1995 constitution came much later, after the Derg's fall.",
        topic: "The 1974 revolution",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Emperor Haile Selassie I was overthrown in:",
        options: ["1930", "1941", "1960", "1974"],
        answer: 3,
        explanation: "Haile Selassie was crowned in 1930, returned from exile in 1941, survived a coup attempt in 1960 and was finally deposed by the Derg in 1974. Keeping these dates in sequence is a common revision task.",
        topic: "Haile Selassie",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "Emperor Tewodros II died at:",
        options: ["Adwa", "Axum", "Magdala", "Lalibela"],
        answer: 2,
        explanation: "Tewodros II, who worked to reunify the Ethiopian highlands, died at Magdala in 1868 after a British expedition was sent to free hostages he had detained. Adwa is linked to Menelik II in 1896, not to Tewodros.",
        topic: "Pre-Menelik empire",
        difficulty: "Intermediate",
        source: "practice"
      },
      {
        q: "The victory at Adwa is important in African history mainly because it:",
        options: ["opened Ethiopia to Italian settlement", "ended the slave trade in Africa", "created the modern Ethiopian army", "was a decisive defeat of a European colonial power that preserved African sovereignty"],
        answer: 3,
        explanation: "At Adwa an African state decisively defeated a European imperial army at a time when much of the continent was being partitioned. It preserved Ethiopia's independence and became a symbol of anti-colonial resistance throughout Africa.",
        topic: "Menelik II and Adwa",
        difficulty: "Advanced",
        source: "practice"
      },
      {
        q: "The 1995 constitution established Ethiopia as a federal republic chiefly in order to:",
        options: ["restore the monarchy", "abolish all regional boundaries", "join the Italian colonial system", "accommodate the country's ethnic and regional diversity through self-government"],
        answer: 3,
        explanation: "After the Derg's centralised rule, the 1995 constitution reorganised Ethiopia as a federation of regional states, giving them a measure of self-government and representation in the House of Federation. It did not restore the monarchy or retain colonial structures.",
        topic: "The 1995 federal order",
        difficulty: "Advanced",
        source: "practice"
      }
    ]
  }
};


// Registry metadata used by the app's technical-status panel and coverage notices.
const QUESTION_BANK = (() => {
  const subjects = Object.keys(EXAM);
  const practiceQuestions = subjects.reduce((n, key) => n + EXAM[key].questions.length, 0);
  const coverage = {};
  subjects.forEach(key => {
    const practice = EXAM[key].questions.length;
    coverage[key] = {
      practice,
      verifiedPast: 0,
      sourcedPastYears: [],
      coverageStatus: 'practice-only',
      disclosure: 'This subject is covered by ' + practice + ' original practice questions written for this app.'
    };
  });
  return {
    version: 1,
    subjects,
    totalQuestions: practiceQuestions,
    practiceQuestions,
    verifiedPastQuestions: 0,
    coverage
  };
})();
