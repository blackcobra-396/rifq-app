// English translations of the hadith titles, segments and simplified explanations
// from src/hadiths.ts (faithful translation of the French `fr` / `explainFr` fields),
// plus English and Arabic translations of the `source` fields of both
// src/hadiths.ts and src/content.ts. Collections, numbers and authenticity
// gradings are kept exactly as in the original French sources.

export const hadithI18n: Record<
  string,
  {
    titleEn: string;
    sourceEn: string;
    sourceAr: string;
    segments: { en: string; explainEn: string }[];
  }
> = {
  "morning-ilm-nafi": {
    titleEn: "After Fajr: beneficial knowledge, good provision, accepted deeds",
    sourceEn:
      "Sunan Ibn Majah 925 — narrated by Umm Salamah: the Prophet ﷺ would say this supplication after the salam of the Fajr prayer. Graded sahih (Darussalam / al-Albani).",
    sourceAr:
      "سنن ابن ماجه 925 — عن أم سلمة: كان النبي ﷺ يقول هذا الدعاء بعد سلام صلاة الفجر. مصنف صحيحاً (دار السلام / الألباني).",
    segments: [
      {
        en: "O Allah, I ask You",
        explainEn: "The believer addresses Allah alone, for He alone is the Giver.",
      },
      {
        en: "for beneficial knowledge",
        explainEn:
          "Beneficial knowledge is that which guides to good and is put into practice, not a mere accumulation of information.",
      },
      {
        en: "good and pure provision",
        explainEn: "Lawful (halal), pure and blessed provision, without doubt or injustice.",
      },
      {
        en: "and accepted deeds",
        explainEn: "A sincere deed for Allah and in accordance with the Sunnah, which Allah accepts.",
      },
    ],
  },
  "morning-bismillah-la-yadurru": {
    titleEn: "Morning and evening protection (3 times)",
    sourceEn:
      "Sunan Abi Dawud 5088 and Jamiʿ at-Tirmidhi 3388 — narrated by ʿUthman ibn ʿAffan: 3 times in the morning and 3 times in the evening. Graded sahih (al-Albani); hasan sahih (at-Tirmidhi).",
    sourceAr:
      "سنن أبي داود 5088 وجامع الترمذي 3388 — عن عثمان بن عفان: ثلاث مرات في الصباح وثلاث مرات في المساء. مصنف صحيحاً (الألباني)؛ حسن صحيح (الترمذي).",
    segments: [
      {
        en: "In the name of Allah, with whose name nothing can harm",
        explainEn:
          "Whoever places himself under the protection of Allah's name is preserved from harm, by His permission.",
      },
      {
        en: "neither on earth nor in heaven",
        explainEn:
          "The protection covers everything on earth and in heaven: nothing escapes Allah's power.",
      },
      {
        en: "He is the All-Hearing, the All-Knowing",
        explainEn: "Allah hears His servant's supplication and knows his situation perfectly.",
      },
    ],
  },
  "morning-afini": {
    titleEn: "Wellbeing in the body, hearing and sight (3 times)",
    sourceEn:
      "Sunan Abi Dawud 5090 — Abu Bakrah would repeat it 3 times in the morning and 3 times in the evening, following the Prophet ﷺ. Chain graded hasan.",
    sourceAr:
      "سنن أبي داود 5090 — كان أبو بكرة يكرره ثلاث مرات في الصباح وثلاث مرات في المساء اتباعاً للنبي ﷺ. إسناده مصنف حسناً.",
    segments: [
      {
        en: "O Allah, grant me wellbeing in my body",
        explainEn:
          "One asks for ʿafiyah: health and preservation of the body from illness and trials.",
      },
      {
        en: "wellbeing in my hearing and in my sight",
        explainEn:
          "Hearing and sight are two great blessings: one asks to preserve them and to use them in obedience.",
      },
      {
        en: "None has the right to be worshipped except You",
        explainEn: "Affirmation of tawhid: none has the right to be worshipped in truth except Allah.",
      },
      {
        en: "I seek refuge in You from disbelief and poverty",
        explainEn:
          "One seeks refuge from disbelief, which ruins religion, and from poverty, which can test one's faith.",
      },
      {
        en: "I seek refuge in You from the punishment of the grave",
        explainEn: "One asks for deliverance in the first stage of the Hereafter.",
      },
    ],
  },
  "morning-sayyid-istighfar": {
    titleEn: "Sayyid al-Istighfar, the best way to seek forgiveness",
    sourceEn:
      "Sahih al-Bukhari 6306 — Sayyid al-Istighfar, said with conviction in the morning or the evening.",
    sourceAr: "صحيح البخاري 6306 — سيد الاستغفار، يُقال بيقين في الصباح أو المساء.",
    segments: [
      {
        en: "You are my Lord… You created me and I am Your servant",
        explainEn: "Acknowledging that Allah is the Lord, the Creator, and that we are His servants.",
      },
      {
        en: "I uphold Your covenant and Your promise as best I can",
        explainEn:
          "Remaining faithful to faith and obedience according to one's ability, while acknowledging one's weakness.",
      },
      {
        en: "I seek refuge in You from the evil of what I have done",
        explainEn: "Seeking refuge with Allah from the consequences of one's own faults.",
      },
      {
        en: "I acknowledge Your blessings and I acknowledge my sin",
        explainEn:
          "Acknowledging Allah's blessings with gratitude, and one's sin with regret and repentance.",
      },
      {
        en: "Forgive me, for none forgives sins except You",
        explainEn: "Asking forgiveness from Allah alone, for He alone forgives sins.",
      },
    ],
  },
  "morning-bika-asbahna": {
    titleEn: "By You we enter the morning",
    sourceEn:
      "Jamiʿ at-Tirmidhi 3391 — graded hasan by at-Tirmidhi; authenticated as sahih by some verifiers.",
    sourceAr: "جامع الترمذي 3391 — حسّنه الترمذي؛ وصححه بعض المحققين.",
    segments: [
      {
        en: "By You we enter the morning and the evening",
        explainEn:
          "Every new day is a blessing from Allah: it is by Him alone that we reach the morning and the evening.",
      },
      {
        en: "By You we live and die",
        explainEn: "Life and death are in the hands of Allah alone.",
      },
      {
        en: "And to You is the return",
        explainEn: "The final return is to Allah, for judgement and recompense.",
      },
    ],
  },
  "morning-subhanallah-100": {
    titleEn: "SubhanAllah wa bihamdihi, 100 times in the morning and evening",
    sourceEn: "Sahih Muslim 2692 — narrated by Abu Hurayrah.",
    sourceAr: "صحيح مسلم 2692 — عن أبي هريرة.",
    segments: [
      {
        en: "Whoever says in the morning and the evening",
        explainEn:
          "A dhikr said at the beginning and at the end of the day, so that the whole day is in the remembrance of Allah.",
      },
      {
        en: "'Glory and praise be to Allah', one hundred times",
        explainEn:
          "Declaring Allah free of every defect and praising Him for His blessings, one hundred times.",
      },
      {
        en: "No one will come on the Day of Resurrection with anything better",
        explainEn:
          "An immense reward for an easy act: this shows the value of dhikr with Allah.",
      },
    ],
  },
  "morning-kalimatan": {
    titleEn: "Two words light on the tongue, heavy in the scale",
    sourceEn:
      "Sahih al-Bukhari 6406 and Sahih Muslim 2694 — narrated by Abu Hurayrah; the last hadith of Sahih al-Bukhari.",
    sourceAr:
      "صحيح البخاري 6406 وصحيح مسلم 2694 — عن أبي هريرة؛ آخر حديث في صحيح البخاري.",
    segments: [
      {
        en: "Two words light on the tongue",
        explainEn: "They are easy to pronounce and require almost no effort.",
      },
      {
        en: "Heavy in the scale",
        explainEn: "Their reward is immense in the scale of deeds on the Day of Judgement.",
      },
      {
        en: "Beloved to the Most Merciful",
        explainEn: "Allah loves this dhikr and loves the one who pronounces it.",
      },
      {
        en: "'Glory and praise be to Allah', 'Glory be to Allah the Most Great'",
        explainEn: "Declaring Allah's perfection, praising Him and proclaiming His greatness.",
      },
    ],
  },
  "morning-la-ilaha-100": {
    titleEn: "La ilaha illa Allah, 100 times in the day",
    sourceEn:
      "Sahih al-Bukhari 3293 and Sahih Muslim 2691 — narrated by Abu Hurayrah (excerpt).",
    sourceAr: "صحيح البخاري 3293 وصحيح مسلم 2691 — عن أبي هريرة (مقتطف).",
    segments: [
      {
        en: "None has the right to be worshipped except Allah, alone without partner",
        explainEn: "The foundation of tawhid: worshipping Allah alone and denying Him any partner.",
      },
      {
        en: "His is the dominion and His is the praise, and He is able to do all things",
        explainEn:
          "Dominion and praise belong to Allah alone, and His power encompasses all things.",
      },
      {
        en: "Equal to freeing ten slaves, one hundred good deeds recorded, one hundred bad deeds erased",
        explainEn:
          "The immense merit of the dhikr of tawhid: multiplied reward and wide forgiveness.",
      },
      {
        en: "A protection from Satan that day until evening",
        explainEn:
          "Dhikr is a fortress that protects the Muslim from Satan's whisperings throughout the day.",
      },
    ],
  },
  "morning-mosque": {
    titleEn: "Going to the mosque in the morning and evening",
    sourceEn: "Sahih al-Bukhari 662 and Sahih Muslim 669 — narrated by Abu Hurayrah.",
    sourceAr: "صحيح البخاري 662 وصحيح مسلم 669 — عن أبي هريرة.",
    segments: [
      {
        en: "Whoever goes to the mosque in the morning or the evening",
        explainEn: "Going to the mosque morning and evening: regularity in frequenting the house of Allah.",
      },
      {
        en: "Allah prepares for him a place of honour in Paradise",
        explainEn:
          "The 'nuzul' is the welcome prepared for a guest: Allah honours those who frequent His houses.",
      },
      {
        en: "Every time he goes in the morning or the evening",
        explainEn: "The reward is renewed with every trip: no step is lost.",
      },
    ],
  },
  "morning-fajr-jamaa": {
    titleEn: "Fajr in congregation equals a whole night",
    sourceEn: "Sahih Muslim 656 — narrated by ʿUthman ibn ʿAffan.",
    sourceAr: "صحيح مسلم 656 — عن عثمان بن عفان.",
    segments: [
      {
        en: "Isha in congregation equals half the night in prayer",
        explainEn:
          "The immense merit of praying in congregation, especially for the prayers that are hard on the soul.",
      },
      {
        en: "Fajr in congregation equals the whole night",
        explainEn:
          "Whoever attends Fajr in congregation obtains, by Allah's grace, the reward of a whole night of prayer.",
      },
    ],
  },
  "morning-bardayn": {
    titleEn: "The two cool prayers: Fajr and Asr",
    sourceEn:
      "Sahih al-Bukhari 574 and Sahih Muslim 635 — narrated by Abu Musa al-Ashʿari.",
    sourceAr: "صحيح البخاري 574 وصحيح مسلم 635 — عن أبي موسى الأشعري.",
    segments: [
      {
        en: "Whoever prays the two cool prayers",
        explainEn:
          "The 'two cool prayers' are Fajr and Asr, at the cool times of the day; they are the heaviest prayers for the hypocrites.",
      },
      {
        en: "Will enter Paradise",
        explainEn:
          "Preserving them is a great cause of entering Paradise, by Allah's grace and mercy.",
      },
    ],
  },
  "morning-din-yusr": {
    titleEn: "Religion is ease: seek help from the morning and the evening",
    sourceEn: "Sahih al-Bukhari 39 — narrated by Abu Hurayrah.",
    sourceAr: "صحيح البخاري 39 — عن أبي هريرة.",
    segments: [
      {
        en: "Religion is ease",
        explainEn: "Islam is a religion of ease and mercy, not of hardship.",
      },
      {
        en: "No one makes it hard but it overcomes him",
        explainEn: "Whoever imposes on himself more than he can bear ends up giving up.",
      },
      {
        en: "Aim for what is right, come close to the best, and rejoice",
        explainEn: "Do good as best you can and rejoice in the reward.",
      },
      {
        en: "Seek help from the morning, the evening and part of the night",
        explainEn:
          "Spread worship over the times of energy: the beginning of the day, the end of the day and part of the night.",
      },
    ],
  },
  "prayer-river": {
    titleEn: "The five prayers like a river at your door",
    sourceEn: "Sahih al-Bukhari 528 and Sahih Muslim 667 — narrated by Abu Hurayrah.",
    sourceAr: "صحيح البخاري 528 وصحيح مسلم 667 — عن أبي هريرة.",
    segments: [
      {
        en: "If there were a river at your door in which you bathed five times a day",
        explainEn: "An image used by the Prophet ﷺ: washing repeatedly removes all dirt.",
      },
      {
        en: "Would any of his dirt remain? No, none",
        explainEn: "The Companions confirm: repetition purifies completely.",
      },
      {
        en: "That is the example of the five prayers: Allah erases sins by them",
        explainEn: "The five prayers purify the heart from sins as water purifies the body.",
      },
    ],
  },
  "prayer-tuhur": {
    titleEn: "Purity is half of faith",
    sourceEn: "Sahih Muslim 223 — narrated by Abu Malik al-Ashʿari (excerpt).",
    sourceAr: "صحيح مسلم 223 — عن أبي مالك الأشعري (مقتطف).",
    segments: [
      {
        en: "Purity is half of faith",
        explainEn:
          "Outward and inward purity is worth half of faith, so great is its importance.",
      },
      {
        en: "'Praise be to Allah' fills the scale",
        explainEn: "The reward of praise is immense: it fills the scale of good deeds.",
      },
      {
        en: "Prayer is light",
        explainEn: "Prayer is a light in the heart, in the grave and on the Day of Judgement.",
      },
      {
        en: "Charity is proof, and patience is illumination",
        explainEn:
          "Charity proves the sincerity of faith; patience gives light despite difficulty.",
      },
      {
        en: "The Quran is an argument for you or against you",
        explainEn:
          "For whoever acts according to the Quran, it will plead for him; for whoever turns away from it, it will plead against him.",
      },
    ],
  },
  "prayer-angels": {
    titleEn: "The angels pray for the one who waits for prayer",
    sourceEn: "Sahih al-Bukhari 659 and Sahih Muslim 649 — narrated by Abu Hurayrah.",
    sourceAr: "صحيح البخاري 659 وصحيح مسلم 649 — عن أبي هريرة.",
    segments: [
      {
        en: "The angels pray for you as long as you remain in your place of prayer",
        explainEn: "The merit of remaining seated after prayer for dhikr and supplication.",
      },
      {
        en: "As long as you do not break your ablution",
        explainEn: "Remaining in a state of ablution maintains the angels' supplication.",
      },
      {
        en: "They say: 'O Allah, forgive him; O Allah, have mercy on him'",
        explainEn: "The angels' supplication is answered by Allah's permission: an immense honour.",
      },
    ],
  },
  "constancy-deeds": {
    titleEn: "The most beloved deeds are the most consistent",
    sourceEn: "Sahih al-Bukhari 6464 — narrated by ʿAisha (excerpt).",
    sourceAr: "صحيح البخاري 6464 — عن عائشة (مقتطف).",
    segments: [
      {
        en: "Aim for what is right and come close to the best",
        explainEn:
          "Aim for what is right, and if you cannot reach it perfectly, come close to it according to your means.",
      },
      {
        en: "No one will enter Paradise by his deeds alone",
        explainEn:
          "Entry into Paradise is by Allah's grace and mercy; deeds are its cause, not its price.",
      },
      {
        en: "The most beloved deeds are the most consistent, even if small",
        explainEn: "The small consistent act is better than the great act that is abandoned.",
      },
    ],
  },
  "character-intentions": {
    titleEn: "Actions are but by intentions",
    sourceEn:
      "Sahih al-Bukhari 1 and Sahih Muslim 1907 — narrated by ʿUmar ibn al-Khattab (excerpt).",
    sourceAr: "صحيح البخاري 1 وصحيح مسلم 1907 — عن عمر بن الخطاب (مقتطف).",
    segments: [
      {
        en: "Actions are but by intentions",
        explainEn: "The validity and acceptance of an act depend on a sincere intention.",
      },
      {
        en: "Every person shall have only that which he intended",
        explainEn:
          "The reward follows the intention: whoever aims for Allah obtains Him, whoever aims for this world obtains only it.",
      },
    ],
  },
  "character-speak-good": {
    titleEn: "Speak good or remain silent",
    sourceEn:
      "Sahih al-Bukhari 6018 and Sahih Muslim 47 — narrated by Abu Hurayrah (excerpt).",
    sourceAr: "صحيح البخاري 6018 وصحيح مسلم 47 — عن أبي هريرة (مقتطف).",
    segments: [
      {
        en: "Whoever believes in Allah and the Last Day",
        explainEn: "Guarding one's tongue is a sign of complete faith and awareness of the Judgement.",
      },
      {
        en: "Let him speak good or remain silent",
        explainEn: "Speech is either useful, so it is said, or harmful, so it is left.",
      },
    ],
  },
  "character-love-brother": {
    titleEn: "Loving for one's brother what one loves for oneself",
    sourceEn: "Sahih al-Bukhari 13 and Sahih Muslim 45 — narrated by Anas ibn Malik.",
    sourceAr: "صحيح البخاري 13 وصحيح مسلم 45 — عن أنس بن مالك.",
    segments: [
      {
        en: "None of you truly believes",
        explainEn: "This is the negation of complete faith, not of faith itself.",
      },
      {
        en: "Until he loves for his brother what he loves for himself",
        explainEn: "A heart free of envy, which loves good for the Muslims as for itself.",
      },
    ],
  },
  "character-make-easy": {
    titleEn: "Make things easy and do not make them difficult",
    sourceEn: "Sahih al-Bukhari 69 and Sahih Muslim 1734 — narrated by Anas ibn Malik.",
    sourceAr: "صحيح البخاري 69 وصحيح مسلم 1734 — عن أنس بن مالك.",
    segments: [
      {
        en: "Make things easy and do not make them difficult",
        explainEn: "Gentleness in calling to Allah, in teaching and in relationships.",
      },
      {
        en: "Give glad tidings and do not repel people",
        explainEn:
          "Drawing people towards good through Allah's mercy, without repelling them through harshness.",
      },
    ],
  },
  "character-quran-learn": {
    titleEn: "The best of you learns the Quran and teaches it",
    sourceEn: "Sahih al-Bukhari 5027 — narrated by ʿUthman ibn ʿAffan.",
    sourceAr: "صحيح البخاري 5027 — عن عثمان بن عفان.",
    segments: [
      {
        en: "The best of you",
        explainEn: "An immense excellence for whoever occupies himself with the Book of Allah.",
      },
      {
        en: "Is the one who learns the Quran and teaches it",
        explainEn:
          "Learning the Quran: its recitation, understanding and practice, then teaching it to others.",
      },
    ],
  },
  "character-muslim-tongue": {
    titleEn: "The Muslim keeps others safe from his tongue and his hand",
    sourceEn:
      "Sahih al-Bukhari 10 and Sahih Muslim 40 — narrated by ʿAbdullah ibn ʿAmr.",
    sourceAr: "صحيح البخاري 10 وصحيح مسلم 40 — عن عبد الله بن عمرو.",
    segments: [
      {
        en: "The Muslim keeps others safe from his tongue and his hand",
        explainEn: "Complete Islam is harming no one, neither by word nor by deed.",
      },
      {
        en: "The emigrant is the one who abandons what Allah has forbidden",
        explainEn: "The true, permanent emigration is abandoning sins.",
      },
    ],
  },
};

export const adhkarSourceI18n: Record<string, { sourceEn: string; sourceAr: string }> = {
  "morning-1": {
    sourceEn:
      "Jamiʿ at-Tirmidhi 3391 — graded hasan by at-Tirmidhi; authenticated as sahih by some verifiers.",
    sourceAr: "جامع الترمذي 3391 — حسّنه الترمذي؛ وصححه بعض المحققين.",
  },
  "evening-1": {
    sourceEn:
      "Jamiʿ at-Tirmidhi 3391 — graded hasan by at-Tirmidhi; authenticated as sahih by some verifiers.",
    sourceAr: "جامع الترمذي 3391 — حسّنه الترمذي؛ وصححه بعض المحققين.",
  },
  "morning-2": {
    sourceEn: "Sahih al-Bukhari 6306 — Sayyid al-Istighfar.",
    sourceAr: "صحيح البخاري 6306 — سيد الاستغفار.",
  },
  "evening-2": {
    sourceEn: "Sahih al-Bukhari 6306 — Sayyid al-Istighfar.",
    sourceAr: "صحيح البخاري 6306 — سيد الاستغفار.",
  },
  "after-1": {
    sourceEn: "Sahih Muslim 591 — supplication reported after the prayer.",
    sourceAr: "صحيح مسلم 591 — دعاء مروي بعد الصلاة.",
  },
  "after-2": {
    sourceEn: "Sahih Muslim 591 — supplication reported after the prayer.",
    sourceAr: "صحيح مسلم 591 — دعاء مروي بعد الصلاة.",
  },
  "daily-1": {
    sourceEn: "Sahih al-Bukhari 6405 — 100 times in the day.",
    sourceAr: "صحيح البخاري 6405 — مائة مرة في اليوم.",
  },
};
