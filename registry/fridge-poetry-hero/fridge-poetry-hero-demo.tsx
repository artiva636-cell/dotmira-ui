"use client";
/**
 * Fridge Poetry Hero — usage example written by Dotmira (Dotmira catalog)
 * Author: Dotmira
 * Source: Dotmira
 * License: MIT
 * Dotmira added this header.
 * License text:
 * MIT License
 * 
 * Copyright (c) 2026 Dotmira
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

import * as React from "react";
import { FridgePoetryHero, type FridgePoetryHeroProps } from "@/components/dotmira/fridge-poetry-hero";

type Copy = {
  /** Button text of the language switch. */
  label: string;
  /** BCP 47 code for the lang attribute. */
  lang: string;
  props: FridgePoetryHeroProps & { primaryLabel: string; secondaryLabel: string };
};

/**
 * Usage example: the same hero in ten languages. Every language gives a few wordings of one message; words shared by
 * two wordings are the same magnets and travel between them. Chinese and Japanese pass their words as arrays.
 */
const COPY: Copy[] = [
  {
    label: "EN",
    lang: "en",
    props: {
      eyebrow: "Copy studio · words that rearrange",
      heading: "Write words that move people",
      phrasings: ["write words that move people", "move people with the right words", "the right words move people"],
      spareWords: ["-s", "-ing", "fresh", "ideas", "and", "!"],
      accentWords: ["move"],
      subheading:
        "Draft a headline, rearrange it word by word and keep the version that reads best, with the whole team on the same board.",
      primaryLabel: "Start writing",
      secondaryLabel: "See examples",
      hint: "Drag any word · click or tap the board to rearrange",
      keyboardHint: "← → pick a word · Space lifts or drops it · arrows move it · Enter rearranges · Esc lets go",
      rearrangeLabel: "Rearrange",
      boardLabel: "Word magnets",
    },
  },
  {
    label: "RU",
    lang: "ru",
    props: {
      eyebrow: "Студия текстов · слова меняются местами",
      heading: "Пишите слова, которые трогают людей",
      phrasings: ["пишите слова которые трогают людей", "точные слова трогают людей", "людей трогают точные слова"],
      spareWords: ["и", "ещё", "новые", "идеи", "-ся", "!"],
      accentWords: ["трогают"],
      subheading:
        "Набросайте заголовок, переставьте его по словам и оставьте лучший вариант — вместе со всей командой на одной доске.",
      primaryLabel: "Начать писать",
      secondaryLabel: "Посмотреть примеры",
      hint: "Перетащите любое слово · клик или касание — новая фраза",
      keyboardHint: "← → выбрать слово · Пробел — поднять или опустить · стрелки двигают · Enter — новая фраза · Esc — отпустить",
      rearrangeLabel: "Переставить",
      boardLabel: "Слова-магниты",
    },
  },
  {
    label: "中文",
    lang: "zh",
    props: {
      eyebrow: "文案工作室 · 词语自由组合",
      heading: "写出打动人心的文字",
      phrasings: [
        ["写出", "打动", "人心", "的", "文字"],
        ["好", "文字", "打动", "人心"],
        ["人心", "被", "好", "文字", "打动"],
      ],
      spareWords: ["新", "想法", "和", "！"],
      accentWords: ["打动"],
      subheading: "先写下标题，再逐词调整顺序，留下读起来最好的版本，整个团队在同一块白板上协作。",
      primaryLabel: "开始写作",
      secondaryLabel: "查看示例",
      hint: "拖动任意词语 · 点击或轻触白板即可重新排列",
      keyboardHint: "← → 选择词语 · 空格键拿起或放下 · 方向键移动 · Enter 重新排列 · Esc 松开",
      rearrangeLabel: "重新排列",
      boardLabel: "词语磁贴",
    },
  },
  {
    label: "हिन्दी",
    lang: "hi",
    props: {
      eyebrow: "कॉपी स्टूडियो · शब्द अपनी जगह बदलते हैं",
      heading: "ऐसे शब्द लिखें जो दिल छू लें",
      phrasings: ["ऐसे शब्द लिखें जो दिल छू लें", "सही शब्द दिल छू लेते हैं", "सही शब्द लिखें"],
      spareWords: ["और", "नए", "विचार", "!"],
      accentWords: ["दिल"],
      subheading: "शीर्षक लिखें, उसे शब्द-दर-शब्द बदलें और सबसे अच्छा रूप चुनें — पूरी टीम के साथ एक ही बोर्ड पर।",
      primaryLabel: "लिखना शुरू करें",
      secondaryLabel: "उदाहरण देखें",
      hint: "कोई भी शब्द खींचें · नया क्रम देखने के लिए बोर्ड पर क्लिक या टैप करें",
      keyboardHint: "← → शब्द चुनें · Space से उठाएँ या रखें · तीर कुंजियों से खिसकाएँ · Enter से नया क्रम · Esc से छोड़ें",
      rearrangeLabel: "क्रम बदलें",
      boardLabel: "शब्द मैग्नेट",
    },
  },
  {
    label: "ES",
    lang: "es",
    props: {
      eyebrow: "Estudio de textos · palabras que cambian de sitio",
      heading: "Escribe palabras que mueven a la gente",
      phrasings: [
        "escribe palabras que mueven a la gente",
        "las palabras justas mueven a la gente",
        "mueve a la gente con palabras justas",
      ],
      spareWords: ["y", "nuevas", "ideas", "-s", "¡", "!"],
      accentWords: ["mueven", "mueve"],
      subheading:
        "Escribe un titular, reordénalo palabra a palabra y quédate con la versión que mejor suena, con todo el equipo en el mismo tablero.",
      primaryLabel: "Empezar a escribir",
      secondaryLabel: "Ver ejemplos",
      hint: "Arrastra cualquier palabra · haz clic o toca el tablero para reordenar",
      keyboardHint: "← → elegir palabra · Espacio la levanta o la suelta · las flechas la mueven · Enter reordena · Esc la suelta",
      rearrangeLabel: "Reordenar",
      boardLabel: "Palabras imantadas",
    },
  },
  {
    label: "العربية",
    lang: "ar",
    props: {
      dir: "rtl",
      eyebrow: "استوديو النصوص · كلمات تتبدّل أماكنها",
      heading: "اكتب كلمات تلامس القلوب",
      phrasings: ["اكتب كلمات تلامس القلوب", "الكلمات الصادقة تلامس القلوب", "تلامس القلوب كلمات صادقة"],
      spareWords: ["و", "أفكار", "جديدة", "!"],
      accentWords: ["تلامس"],
      subheading: "اكتب عنوانًا، وأعد ترتيبه كلمةً كلمة، واحتفظ بالصيغة الأجمل، مع فريقك كله على اللوحة نفسها.",
      primaryLabel: "ابدأ الكتابة",
      secondaryLabel: "شاهد أمثلة",
      hint: "اسحب أي كلمة · انقر أو المس اللوحة لإعادة الترتيب",
      keyboardHint: "← → لاختيار كلمة · المسافة لرفعها أو وضعها · الأسهم لتحريكها · Enter لإعادة الترتيب · Esc للإفلات",
      rearrangeLabel: "أعد الترتيب",
      boardLabel: "كلمات مغناطيسية",
    },
  },
  {
    label: "FR",
    lang: "fr",
    props: {
      eyebrow: "Studio d’écriture · des mots qui changent de place",
      heading: "Écrivez des mots qui touchent les gens",
      phrasings: [
        "écrivez des mots qui touchent les gens",
        "les mots justes touchent les gens",
        "touchez les gens avec des mots justes",
      ],
      spareWords: ["et", "idées", "neuves", "-s", "!"],
      accentWords: ["touchent", "touchez"],
      subheading:
        "Rédigez un titre, réorganisez-le mot par mot et gardez la version qui sonne le mieux, avec toute l’équipe sur le même tableau.",
      primaryLabel: "Commencer à écrire",
      secondaryLabel: "Voir des exemples",
      hint: "Faites glisser un mot · cliquez ou touchez le tableau pour réorganiser",
      keyboardHint: "← → choisir un mot · Espace le soulève ou le pose · les flèches le déplacent · Entrée réorganise · Échap le lâche",
      rearrangeLabel: "Réorganiser",
      boardLabel: "Mots aimantés",
    },
  },
  {
    label: "PT",
    lang: "pt",
    props: {
      eyebrow: "Estúdio de textos · palavras que trocam de lugar",
      heading: "Escreva palavras que tocam as pessoas",
      phrasings: [
        "escreva palavras que tocam as pessoas",
        "as palavras certas tocam as pessoas",
        "toque as pessoas com palavras certas",
      ],
      spareWords: ["e", "novas", "ideias", "-s", "!"],
      accentWords: ["tocam", "toque"],
      subheading:
        "Escreva um título, reorganize-o palavra por palavra e fique com a versão que soa melhor, com toda a equipe no mesmo quadro.",
      primaryLabel: "Começar a escrever",
      secondaryLabel: "Ver exemplos",
      hint: "Arraste qualquer palavra · clique ou toque no quadro para reorganizar",
      keyboardHint: "← → escolher palavra · Espaço levanta ou solta · as setas movem · Enter reorganiza · Esc solta",
      rearrangeLabel: "Reorganizar",
      boardLabel: "Palavras magnéticas",
    },
  },
  {
    label: "日本語",
    lang: "ja",
    props: {
      eyebrow: "コピースタジオ・言葉が入れ替わる",
      heading: "心に届く言葉を書こう",
      phrasings: [
        ["心", "に", "届く", "言葉", "を", "書こう"],
        ["言葉", "が", "心", "を", "動かす"],
        ["届く", "言葉", "で", "心", "を", "動かす"],
      ],
      spareWords: ["新しい", "アイデア", "と", "！"],
      accentWords: ["届く", "動かす"],
      subheading: "見出しを書き、言葉をひとつずつ並べ替えて、いちばん読みやすい形を残しましょう。チーム全員が同じボードで作業できます。",
      primaryLabel: "書きはじめる",
      secondaryLabel: "例を見る",
      hint: "言葉をドラッグ・ボードをクリックかタップで並べ替え",
      keyboardHint: "← → で言葉を選ぶ／Space で持ち上げる・置く／矢印キーで動かす／Enter で並べ替え／Esc で離す",
      rearrangeLabel: "並べ替える",
      boardLabel: "言葉のマグネット",
    },
  },
  {
    label: "DE",
    lang: "de",
    props: {
      eyebrow: "Textstudio · Wörter, die den Platz wechseln",
      heading: "Schreib Worte, die Menschen bewegen",
      phrasings: ["schreib Worte die Menschen bewegen", "die richtigen Worte bewegen Menschen", "bewege Menschen mit den richtigen Worten"],
      spareWords: ["und", "neue", "Ideen", "-s", "!"],
      accentWords: ["bewegen", "bewege"],
      subheading:
        "Schreib eine Überschrift, stell sie Wort für Wort um und behalte die Fassung, die am besten klingt – mit dem ganzen Team am selben Board.",
      primaryLabel: "Jetzt schreiben",
      secondaryLabel: "Beispiele ansehen",
      hint: "Zieh ein beliebiges Wort · Klick oder Tippen aufs Board stellt um",
      keyboardHint: "← → Wort wählen · Leertaste hebt es an oder legt es ab · Pfeile bewegen es · Enter stellt um · Esc lässt los",
      rearrangeLabel: "Umstellen",
      boardLabel: "Wortmagnete",
    },
  },
];

export default function FridgePoetryHeroDemo() {
  const [index, setIndex] = React.useState(0);
  const copy = COPY[index] ?? COPY[0];
  const { primaryLabel, secondaryLabel, ...props } = copy.props;
  return (
    <div className="flex min-h-full w-full flex-col bg-background">
      <div lang={copy.lang} className="flex flex-1 flex-col">
        <FridgePoetryHero
          key={copy.lang}
          {...props}
          primaryAction={{ label: primaryLabel, href: "#" }}
          secondaryAction={{ label: secondaryLabel, href: "#" }}
          holdSeconds={2.8}
          className="flex-1"
        />
      </div>
      <div role="group" aria-label="Language of the example" className="flex flex-wrap justify-center gap-1.5 px-4 pb-5">
        {COPY.map((c, i) => (
          <button
            key={c.lang}
            type="button"
            lang={c.lang}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className="inline-flex h-7 items-center rounded-full border border-border bg-background px-2.5 font-mono text-[11px] text-muted-foreground outline-none transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
