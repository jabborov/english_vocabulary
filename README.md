# English Vocabulary

A free website for learning English vocabulary. The words come from BBC Learning English *6 Minute English* episodes and are grouped by topic.

For each word you get:
- an English meaning
- a British IPA transcription
- an Uzbek translation
- example sentences for every CEFR level, from A1 to C2

**Live site:** https://jabborov.github.io/english_vocabulary/

> [!TIP]
> ### 🎧 PDF and audio files on Telegram
> Get the **PDF** and **audio** files of the *6 Minute English* episodes on the Telegram channel:
>
> [![Telegram: @SixMinutesEnglishBBC](https://img.shields.io/badge/Telegram-@SixMinutesEnglishBBC-26A5E4?style=for-the-badge&logo=telegram&logoColor=white)](https://t.me/SixMinutesEnglishBBC)
>
> 👉 **https://t.me/SixMinutesEnglishBBC**

## Features

- 🗂️ **Two parts:** topics are split into Part 1 and Part 2.
- 🔍 **Search:** the search box on the main page finds any word, Uzbek translation or meaning in **both Part 1 and Part 2**, whichever part is open. Each result shows its part and topic (e.g. `Part 1 · 0001 · Blood Doping`) and opens that topic in the right part. Results from the open part come first; a word that is in both parts is listed under each. Press **/** to jump to the search box, **Enter** to open the first result and **Esc** to clear.
- 🔤 **Transcription:** British IPA for every word.
- 🔁 **Irregular verbs:** past simple and past participle forms (e.g. *go → went → gone*).
- 🔄 **Synonyms and opposites:** shown for adjectives, nouns, verbs, adverbs, determiners and pronouns (e.g. *cheap → expensive*, *success → failure*, *increase → decrease*, *quickly → slowly*, *many → few*). Turn them on or off with the **⇄ Synonyms** button.
- 🇺🇿 **Uzbek translation:** every word is translated into Uzbek.
- 📈 **CEFR levels:** the **A**, **B** and **C** buttons show the example sentences of both levels in the group (A1 + A2, B1 + B2, C1 + C2). They can be combined: **A** and **C** together show A1, A2, C1 and C2.
- 🌐 **Translate:** shows the Uzbek translation under each example sentence: the A1–C2 sentences of the selected level groups (**A**, **B**, **C**), and the original example sentence when no group is selected. Turn it on or off with the **文 Translate** button.
- ★ **Today:** press **☆ Today** on a word card to add it to today's review list. The **★ Today** button on the main page shows the list, with **Clear** (remove all words) and **Copy URL** (a link that opens the same list on another device).
- 🔎 **Synonym details:** every synonym and opposite has a dotted underline and can be clicked. Words that are in a topic (Part 1 or Part 2) keep the normal colour; words that are not in any topic are green and come from the synonym dictionary (`extra/`). Clicking one opens a popup with all the word's synonyms and opposites: each original word with its pronunciation, Uzbek translation, English explanation and A, B, C example sentences with their Uzbek translations (the clicked word is highlighted).
- ⤓ **Last word:** press **⤓ Last word** on a word card to mark that word (e.g. where you stopped). Only one word is marked; marking another word moves the mark, and pressing it again on the marked word removes it. The mark is saved in the browser. The **⤓ Last word** button on the main page opens that topic and scrolls to the word.
- ⭐ **Completed topics:** press the ☆ star next to a topic number on the main page to mark the topic as completed. The star turns gold (★) and the topic card fades. Press the star again to undo. Saved in the browser, separately for Part 1 and Part 2.
- 🎲 **Random word:** practise with a random word.
- ✅ **Progress:** mark words as memorized, weak or to learn.
- 🌙 **Dark mode:** switch between light and dark themes.
- 🎧 **PDF and audio:** the card on the main page opens the [Telegram channel](https://t.me/SixMinutesEnglishBBC) with the PDF and audio files of the episodes.

## Content

| Part | Topics | Words | Example sentences |
|---|---|---|---|
| Part 1 | **508** | **11,574** | **69,444** |
| Part 2 | **106** | **3,166** | **18,996** |
| **Total** | **614** | **14,740** | **88,440** |

Example sentences = the A1–C2 sentences (six per word). Every word also has its original example sentence, and all sentences have Uzbek translations.

### New in Part 2

**26 new topics (0081–0106, 731 words):**

| # | Topic | Words |
|---|---|---|
| 0081 | Clouds | 27 |
| 0082 | Tribal Protest over Indian Mine | 41 |
| 0083 | Moon Landing | 25 |
| 0084 | Couch Surfing | 21 |
| 0085 | Tanning | 39 |
| 0086 | Could Vaccines Cure Cancer | 29 |
| 0087 | Aussie Town Gets Own Money | 25 |
| 0088 | Gold Vending Machine | 35 |
| 0089 | Lonely Bug | 23 |
| 0090 | Going Gliding | 40 |
| 0091 | Dancing into Old Age | 21 |
| 0092 | House Swap | 15 |
| 0093 | Learning from Different Generations | 26 |
| 0094 | Workaholism | 35 |
| 0095 | Fighting Poor Sanitation | 25 |
| 0096 | Spring Cleaning | 31 |
| 0097 | Horoscopes and Astrology | 28 |
| 0098 | Smells and Memories | 35 |
| 0099 | St George's Day | 37 |
| 0100 | Are Microplastics Harming Us | 26 |
| 0101 | Staycations | 32 |
| 0102 | Happiness | 23 |
| 0103 | April Fool's Day | 29 |
| 0104 | A Good Night's Rest | 23 |
| 0105 | Keeping in Touch | 25 |
| 0106 | Is Gen Z Getting Less Intelligent | 15 |

**15 words added to existing topics:**

| # | Topic | Added words |
|---|---|---|
| 0001 | Agriculture | diet, food secure, priority, essentially, continent, catching up |
| 0002 | Tea Drinking in the UK | through this tea set, tea-aholic, great deal of propaganda, tied in with, Methodism |
| 0003 | London English | pin |
| 0004 | The London Tube | carriage, visually impaired, soundtrack |

## Project structure

```
english_vocabulary/
├── index.html             # Home page: topic list, search (Part 1 + Part 2), Part 1/2 and Random buttons
├── topic.html             # Topic page: all words of one topic
├── data_part1.js          # Part 1 words: meaning, IPA, Uzbek translation, example
├── examples_part1.js      # Part 1 example sentences (A1–C2)
├── data.js                # Part 2 words: meaning, IPA, Uzbek translation, example
├── examples.js            # Part 2 example sentences (A1–C2)
├── irregular.js           # Irregular verbs: past simple and past participle forms
├── tr-loader.js           # Loads one topic's Uzbek translations only when needed
├── translations/          # Uzbek translations of the A1–C2 example sentences, one file per topic
│   ├── part1/             # 0001.js … 0508.js
│   └── part2/             # 0001.js … 0106.js
├── synonyms.js            # Synonyms and opposites for adjectives, nouns, verbs, adverbs, determiners and pronouns
├── random.js              # Random word feature
├── today.js               # Today review list (main page), Clear and Copy URL
├── extra/                 # Synonym dictionary: index.js (word list) + a.js … z.js (entries, loaded when needed)
├── word-info.js           # Synonym/opposite details popup (dotted underline links)
├── last-word.js           # Last word: the word you marked (saved; main page button opens it)
├── scroll.js              # ↑ / ↓ buttons to jump to the top or bottom of a page
├── test.js                # Page tests (Node.js + jsdom)
└── README.md              # This file
```

## Run locally

No build step is needed. Open `index.html`, or run:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## License

This project is released under the **MIT License**. You are free to use, copy, modify and share it, including for commercial use, as long as you keep the original copyright and license notice. The software is provided "as is", without any warranty.


