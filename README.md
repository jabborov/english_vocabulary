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
- 💬 **Idioms:** the **Idioms** button next to **Part 2** on the main page lists the idiom lessons as cards, like the topics of Part 1 and Part 2 (number, title, idiom count, the lesson's idioms and a ☆ star to mark the lesson completed). **Open lesson →** opens the lesson page, which has the same design as a topic page: each idiom is a card with its meaning, other forms (**ALSO**), a usage note (**NOTE**) and example sentences. Separable idioms are marked **S**: the object can go between the verb and the particle (*put on your coat* / *put your coat on*). The search box searches the lesson's idioms, meanings, notes and examples. Lessons with exercises end with them: **A** (choose the answer; right answers turn green, wrong ones red) and **B** (fill in the blanks, with **Check** and **Show answers**). **← All lessons** goes back to the lesson list; links at the bottom open the previous and next lesson.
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
| Part 2 | **120** | **3,452** | **20,712** |
| **Total** | **628** | **15,026** | **90,156** |

Example sentences = the A1–C2 sentences (six per word). Every word also has its original example sentence, and all sentences have Uzbek translations.

**Idioms:** 2 lessons, 24 idioms, 51 example sentences; Lesson 1 has exercises A and B.

## Project structure

```
english_vocabulary/
├── index.html             # Home page: topic list, search (Part 1 + Part 2), Part 1/2 and Random buttons
│                          #   (the Idioms button lists the idiom lessons)
├── topic.html             # Topic page: all words of one topic
├── idioms.html            # Idiom lesson page: idiom cards, search, exercises
├── idioms.js              # Idiom lessons: meaning, other forms, usage note, separable (S), examples, exercises
├── data_part1.js          # Part 1 words: meaning, IPA, Uzbek translation, example
├── examples_part1.js      # Part 1 example sentences (A1–C2)
├── data.js                # Part 2 words: meaning, IPA, Uzbek translation, example
├── examples.js            # Part 2 example sentences (A1–C2)
├── irregular.js           # Irregular verbs: past simple and past participle forms
├── tr-loader.js           # Loads one topic's Uzbek translations only when needed
├── translations/          # Uzbek translations of the A1–C2 example sentences, one file per topic
│   ├── part1/             # 0001.js … 0508.js
│   └── part2/             # 0001.js … 0120.js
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


