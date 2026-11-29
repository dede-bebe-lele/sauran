# Сауран: шын тарих · Sauran: true history

**3D-реконструкция сердца средневекового Саурана (XIV–XVI вв.), в которой видно, что доказано, а что — гипотеза. Офлайн ИИ на казахской модели проверяет любое утверждение о Сауране по научным источникам.**

- 🌐 **Онлайн-версия (3D, без ИИ):** https://dede-bebe-lele.github.io/sauran/
- 🎬 **Демо-видео с работающим ИИ (субтитры, музыка):** раздел [Releases](https://github.com/dede-bebe-lele/sauran/releases)

> «…глобальные нейросети плохо распознают нашу историю, культуру и традиции». — К.-Ж. Токаев, Национальный курултай, 14.03.2025.
> ИИ-картинки «древних казахских городов» красивы, но выдуманы. Здесь — наоборот: у каждой части города есть источник.

## Что внутри

| | |
|---|---|
| **3D-город** | Северо-восточные ворота → проспект 200 м → Регистан ≈100×50 м с мечетью, ханакой и медресе 1515 г. — по плану Е.А. Смагулова (2016). Показана северная часть; весь город ≈850×660 м. |
| **«Слои знания»** | Город собирается на глазах: *Сегодня* (руины по опубликованным высотам: стена 3–6 м, мечеть — 9–10 рядов кладки, кварталы — холмы) → *Раскопано* → *+ Письменные источники* (Рузбихан 1509, Васифи) → *+ Гипотезы*. |
| **Слой «Что доказано?»** | 92 карточки деталей и 47 фактов с источником и страницей; цвет — раскопано / письменный источник / гипотеза (Лондонская хартия 2009, Севильские принципы 2011). |
| **ИИ-проверка фактов** | Утверждение из интернета или ChatGPT → вердикт *подтверждено / не подтверждается / не доказано / учёные спорят / данных нет* с цитатами. Числа и ссылки в ответе проверяются по цитатам. Тест: **72/72** (12 утверждений × 3 языка × 2 набора формулировок) — [`AI_TEST.md`](AI_TEST.md). |
| **ИИ-гид** | Отвечает только по источникам; режим сравнения с «обычным ИИ». |
| **Игра** | 8 заданий, 10 реальных находок археологов (фото с лицензией, раскоп, публикация), кяриз — две научные версии, интерьер карханы XVI в., жители с диалогами, асык ату. |
| **Языки** | қазақша · русский · English |

## Запуск с ИИ (локально, офлайн)

Нужны Node.js 18+ и [Ollama](https://ollama.com).

```bash
npm install
npm run build
```

Модель: **ISSAI Qwen3.5-9B-Kazakh** (GGUF, Q4_K_M) с [huggingface.co/issai](https://huggingface.co/issai). Создайте модель под именем `aldar-kk` (или укажите своё имя в `OLLAMA_MODEL`):

```text
# Modelfile
FROM ./ISSAI-Qwen3.5-9B-Kazakh-Q4_K_M.gguf
TEMPLATE {{ .Prompt }}
PARAMETER num_ctx 4096
PARAMETER temperature 0
```

```bash
ollama create aldar-kk -f Modelfile
ollama serve
npm start
```

Сайт: http://localhost:5190. Без Ollama 3D работает, а ИИ честно пишет, что недоступен.

## Как устроено

- `src/three/` — сцена (React Three Fiber): `City.jsx` (план, стена, Регистан, камеры, «Сегодня»), `Quarters.js` (генератор кварталов без пересечений), `Houses.jsx`, `arch.jsx` (материалы и статусы «раскопано / источник / гипотеза»).
- `src/Layers.jsx` — «Слои знания»; `src/Check.jsx` — проверка фактов; `src/FindCard.jsx` — находки; `src/Kariz.jsx` — кяриз.
- `server.mjs` — поиск по базе источников (RAG) + Ollama; правила проверки вердикта и обоснованности.
- `public/data/` — база: `evidence.json` (факты и 27 источников), `parts.json`, `finds.json`.
- `blender/*.py` — собственные скрипты моделей; `sources/*.md` — заметки по источникам (тексты публикаций не выкладываются — авторское право).

## Источники (основные)

Смагулов Е.А. Застройка центральной площади города Сауран XIV–XVI вв. // Поволжская археология. 2016. № 2 (16) · Смагулов Е.А. Средневековый археологический комплекс Сауран // Transoxiana. 2008. № 13 · Sala R., Deom J.-M. The 261 Karez of the Sauran Region // Transoxiana. 2008 · Sala R., Deom J.-M., Clarke D. // Water Science & Technology: Water Supply. 2010 · Рузбихан Исфахани. Михман-наме-йи Бухара. М., 1976 · Васифи. Бадаи ал-вакаи (пер. Болдырева, 1957) · Лерх П.И. 1870 · Бурханов А.А. 2009 · отчёты «Культурное наследие» 2004–2009 (archaeology.kz) · музей-заповедник «Әзірет Сұлтан». Полный список — в игре («О проекте → Источники»).

## Лицензии и авторство материалов

Фото: Yakov Fedorov (CC BY-SA 4.0), Man77 (CC BY-SA 3.0), Туркестанский альбом 1866/1871 (public domain) — Wikimedia Commons. Текстуры Poly Haven (CC0), Kenney и Quaternius (CC0), шрифты Inter / Nunito / PT Serif (SIL OFL), three.js, React, R3F, drei, postprocessing, Vite, glTF-Transform (MIT/Zlib). Модели города, героя и жителей — собственные скрипты Blender. Музыка генерируется кодом.

**Генеративный ИИ при разработке:** Claude Code (Anthropic) — помощь в программировании, скриптах Blender и сборе фактов из источников проекта; OpenAI Codex — строгий рецензент по коду и скриншотам. Идея, направление и решения — автор проекта. Исторические факты — только из научных публикаций, каждый с источником.

---

**EN.** An evidence-based 3D reconstruction of medieval Sauran (Kazakhstan, 14th–16th c.). Every part links to its scholarly source and is coloured as excavated / written source / hypothesis; the “Layers of knowledge” slider rebuilds the city from today’s ruins to the full hypothesis. An offline Kazakh LLM (ISSAI Qwen3.5-9B-Kazakh via Ollama) fact-checks any claim about Sauran against the source base (72/72 on a 3-language benchmark). Run locally with AI as described above; the GitHub Pages build shows the 3D without AI.
