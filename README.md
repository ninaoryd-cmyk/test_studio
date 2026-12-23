> В репозитории также лежит инструмент анализа сайтов конкурентов — см. [ANALYZER.md](ANALYZER.md).

# Локальный AI-аватар стек для Mac (LLM + TTS + липсинк)

Исследование: какие локальные модели дают наилучшее качество HeyGen-подобного пайплайна
(LLM → TTS с клоном голоса → липсинк-видео) на Apple Silicon. Актуально на сентябрь 2026.

> Целевая машина: **Mac Studio, Apple M3 Ultra, 256 ГБ** объединённой памяти
> (819 ГБ/с). Итоговые рекомендации под неё — в разделе 5; разделы 1–4 сохранены
> как общий обзор по ярусам памяти.

---

## TL;DR

| Слой | Лучший выбор на Mac | Запасной вариант | Комментарий |
|---|---|---|---|
| **LLM** | По ярусу памяти: Qwen3-8B → gpt-oss-20b → Qwen3-30B-A3B → gpt-oss-120b (все в MLX 4-bit) | Gemma 3/4, Mistral Small, GLM-4.5-Air | Рантайм: LM Studio (движок MLX) или Ollama ≥0.19 (с марта 2026 использует MLX на Mac) |
| **TTS + клон голоса** | **Qwen3-TTS** через [mlx-audio](https://github.com/Blaizzy/mlx-audio) — Apache-2.0, русский+английский, клон с 3 с аудио, ~5× реального времени на M4 Pro | **Chatterbox Multilingual** (MIT, 23 языка вкл. русский), CosyVoice 2/3 (Apache-2.0, MPS) | XTTS-v2 и F5-TTS отпадают по лицензии (non-commercial) |
| **Липсинк** | На самом Mac: **LivePortrait** (MPS официально) + Wav2Lip / SadTalker — качество среднее, скорость минуты на секунду видео | **Гибрид**: рендер на арендованном NVIDIA GPU — LatentSync 1.6, EchoMimicV3, HeyGem | Честный вывод: HeyGen-уровня липсинка нативно на Apple Silicon пока нет — все топ-модели CUDA-only |

**Главная развилка** — липсинк. LLM и TTS отлично живут на Маке; финальный видеорендер
HeyGen-качества сегодня реалистично делать на облачном NVIDIA GPU (RTX 4090 / A10 в аренду),
оставив всю оркестрацию, LLM и озвучку локально.

---

## 1. LLM по ярусам памяти

Скорость декодирования на Apple Silicon упирается в пропускную способность памяти, поэтому
MoE-модели (мало активных параметров) — «чит-код» для Мака: качество ~30B при скорости ~8B.

| Память | Топ-выбор | Запасной | RAM модели | Скорость |
|---|---|---|---|---|
| **16 ГБ** | Qwen3-8B (MLX 4-bit) | Gemma 3 12B (Q4) | 5–7 ГБ | 25–40 ток/с |
| **24–32 ГБ** | gpt-oss-20b (нативный MXFP4) | Qwen3-32B / Mistral Small (Q4) | 13–20 ГБ | 40–70 ток/с |
| **48–64 ГБ** | Qwen3-30B-A3B (MLX 4-bit, MoE) | Qwen3-Coder-30B-A3B для кода | ~18 ГБ | 60–100+ ток/с на M4 Max |
| **96–128+ ГБ** | gpt-oss-120b (MXFP4, ~61 ГБ) | GLM-4.5-Air, Llama 4 Scout, Mistral Small 4 | 61–95 ГБ | 40–80 ток/с |

Практика:

- **Рантайм**: LM Studio — лучший GUI, умеет и GGUF, и MLX; Ollama 0.19+ — для API/скриптов
  (с марта 2026 на Mac работает на MLX, разрыв с LM Studio закрыт); `mlx-lm` — максимальная
  скорость из Python.
- **Квантование**: MLX 4-bit по умолчанию; Q6/Q8 только если запас RAM ≥30%. Q4_K_M ≈ 92%
  качества FP16 — общепринятый sweet spot.
- **Правило RAM**: вес квантованной модели + KV-кэш (~1–2 ГБ на 32K контекста для ~30B) +
  15–20% на систему. Нехватка запаса — причина №1 «в демо работало, у меня свопится».
- Из новинок 2026 стоит следить за Qwen3.5/3.6 (27B dense — sweet spot для 48+ ГБ) и
  Gemma 4 (Apache-2.0), но у Qwen3/gpt-oss пока самые зрелые MLX-кванты.

## 2. TTS с клонированием голоса (русский + английский)

Поле сузилось жёстко: большинство известных моделей отпадает либо по лицензии
(XTTS-v2 — CPML non-commercial и купить лицензию не у кого; официальные веса F5-TTS — CC-BY-NC;
Fish Speech — платная коммерческая), либо по отсутствию русского (Kokoro, Dia, Spark-TTS,
IndexTTS), либо по отсутствию Mac-порта (Zonos/ZONOS2 — CUDA/mamba-ssm).

Проходят все фильтры (качество + RU/EN + клон + Mac + коммерческая лицензия):

1. **Qwen3-TTS** (Apache-2.0) — zero-shot клон с 3 секунд аудио, русский официально,
   модели 0.6B/1.7B (2.5–4.5 ГБ), через `mlx-audio` замерено **0.2× RTF (5× реального
   времени) на M4 Pro** в 4-bit. Лучший баланс для пайплайна — почти не отъедает память у LLM.
2. **Chatterbox Multilingual / Turbo** (Resemble AI, MIT) — самое высокое качество клона
   (10 с референса), 23 языка вкл. русский, встроенная водяная метка PerTh. Два Mac-пути:
   официальная MPS-адаптация (2–3× vs CPU) и MLX-порт в mlx-audio.
3. **CosyVoice 2/3** (Alibaba, Apache-2.0) — русский подтверждён в статье CosyVoice 3,
   на M2 Max замерено 5× ускорение на MPS. Зрелая альтернатива без MLX-порта.

Инфраструктурная находка: **[mlx-audio](https://github.com/Blaizzy/mlx-audio)** (MIT) — де-факто
единый MLX-рантайм для TTS на Apple Silicon (Qwen3-TTS, Chatterbox, Kokoro, OmniVoice,
KugelAudio и др., квантование 3–8 бит). Если у модели нет своего лучшего Mac-пути — запускать
через него.

## 3. Липсинк / говорящие аватары — честная картина

**Нативно на Apple Silicon HeyGen-уровня сегодня нет.** Все топовые по качеству модели
(LatentSync, EchoMimic, Hallo3, Ditto, Sonic, HunyuanVideo-Avatar, Wan2.2-S2V, HeyGem)
собраны и тестируются только под CUDA/NVIDIA. Блокеры системные: `grid_sampler_3d` и `Conv3D`
не реализованы в PyTorch MPS (только медленный CPU-fallback), Ditto требует TensorRT
(NVIDIA-эксклюзив). LatentSync на M3 подтверждённо не работает
([Discussion #340](https://github.com/bytedance/LatentSync/discussions/340)).

### Что реально работает на Mac сейчас

| Инструмент | Что делает | Mac-статус | Лицензия |
|---|---|---|---|
| **LivePortrait** (Kuaishou) | перенос мимики/движения головы (сам по себе не липсинк) | Официальная поддержка MPS с июля 2024 (`PYTORCH_ENABLE_MPS_FALLBACK=1`), ~20× медленнее RTX 4090, но работает | MIT (но InsightFace-детектор non-commercial — для продукта заменить) |
| **SadTalker** | фото + аудио → говорящая голова с морганием | Работает через CPU-fallback, ~4–8 с/кадр | Apache-2.0 |
| **Wav2Lip** (форки) | точный липсинк по области рта в готовом видео | Работает на MPS/CPU | Веса — только research/non-commercial |

Реалистичное ожидание на Mac: минуты рендера на секунду видео, качество рта заметно ниже
диффузионных моделей. Связка «LivePortrait (движение головы) + Wav2Lip (рот)» — максимум
локального качества сегодня.

### Лучшее качество (нужен NVIDIA GPU — облако или отдельная машина)

- **LatentSync 1.6** (ByteDance, Apache-2.0) — лучшая точность липсинка среди открытых
  моделей 2026, 512px, ~18 ГБ VRAM.
- **EchoMimicV3** (Ant Group, Apache-2.0) / **Hallo3** (MIT) — полноценные аватары из одного
  фото с движением головы и жестами, 12–24 ГБ VRAM.
- **HeyGem.ai / Duix-Avatar** (GuijiAI) — открытый клон HeyGen целиком (фото → 4K-аватар с
  клоном голоса, офлайн), но README прямо требует NVIDIA (RTX 4070+), Windows/Ubuntu.
  Лицензия: бесплатно коммерчески до 100K пользователей / $10M выручки.

### Следить (ранние Metal-порты)

- `stefanskiasan/MuseTalk-Metal` — реимплементация MuseTalk на Metal/CoreML (обновлялась
  в августе 2026, пока 256px и артефакты, не production).
- `ComfyUI-FLOAT_Optimized` — заявлена починка Apple Silicon для FLOAT (сама FLOAT —
  CC BY-NC-ND, коммерчески только через DeepBrain).

## 4. Рекомендуемые пайплайны

### Вариант A — всё локально на Mac (компромисс по качеству видео)

```
LLM (Qwen3-30B-A3B / gpt-oss-20b, LM Studio или Ollama, MLX 4-bit)
  → Qwen3-TTS через mlx-audio (клон голоса, RU/EN)
  → LivePortrait (движение головы, MPS) + Wav2Lip (рот)
```

Плюсы: приватность, ноль облачных затрат. Минусы: качество рта «2023 года», рендер медленный.

### Вариант B — гибрид (HeyGen-качество, рекомендуется)

```
Локально: LLM + Qwen3-TTS (сценарий и озвучка мгновенно, приватно)
Облако (аренда RTX 4090 / A10, ~$0.3–0.7/час): LatentSync 1.6 или EchoMimicV3,
  либо целиком HeyGem как готовый «HeyGen-в-коробке»
```

Плюсы: реальное HeyGen-качество, открытые лицензии (Apache/MIT), платишь только за минуты
рендера. Минусы: видеорендер не офлайн.

---

## 5. Конкретно для Mac Studio M3 Ultra / 256 ГБ

Это высший ярус потребительского железа для локальных LLM: 819 ГБ/с памяти — быстрее
любого M4 Max, уступает только M5 Ultra. 256 ГБ позволяют держать LLM, TTS и липсинк-модели
в памяти одновременно.

### LLM

| Роль | Модель | RAM | Скорость (ориентир) |
|---|---|---|---|
| **Ежедневная рабочая** | **gpt-oss-120b** (нативный MXFP4) | ~61 ГБ | ~50–90 ток/с |
| **Максимум качества** | **Qwen3-235B-A22B** (MLX 4-bit) | ~125–165 ГБ с контекстом | ~16–24 ток/с (замеры MacStories на M3 Ultra) |
| **Максимум скорости** (агенты, массовая генерация сценариев) | Qwen3-30B-A3B (MLX 4-bit) | ~18 ГБ | 100+ ток/с |
| Альтернативы | GLM-4.5-Air (агентные задачи), Llama 4 Scout (огромный контекст), Qwen3-Coder-30B-A3B (код) | 60–95 ГБ | — |

- Рантайм: **LM Studio** (GUI, движок MLX) или **Ollama 0.19+** (API) для повседневного;
  **mlx-lm** — для 235B-класса надёжнее всего.
- GLM-4.6 (357B) в 4-bit (~200 ГБ) упирается в лимит GPU-памяти macOS: по умолчанию GPU
  отдаётся ~75% RAM (~192 ГБ). Лимит поднимается командой
  `sudo sysctl iogpu.wired_limit_mb=230000`, но запас на KV-кэш остаётся минимальный —
  считать экспериментом, а не рабочей конфигурацией. DeepSeek V3.2/V4 и GLM-5 в разумных
  квантах требуют 512 ГБ — не для этой машины.
- Слабое место M3 Ultra — prefill (обработка длинного промпта до первого токена): на
  многостраничных промптах к 235B ожидание заметное. Для интерактива — gpt-oss-120b.

### TTS

Без изменений, запас памяти снимает все ограничения: **Qwen3-TTS** (1.7B) через mlx-audio
как основной, **Chatterbox Multilingual** для A/B-теста качества клона. Можно позволить и
KugelAudio 7B (MIT, 24 европейских языка вкл. русский и украинский) — на 256 ГБ он свободно
живёт рядом с LLM.

### Липсинк

256 ГБ **не снимают** главное ограничение: блокеры топ-моделей — отсутствие CUDA/TensorRT
и нереализованные операции в PyTorch MPS, а не память. Расклад для этой машины:

- Локально: LivePortrait на MPS + Wav2Lip — 76–80-ядерный GPU M3 Ultra делает это терпимым
  для коротких роликов, но качество остаётся ниже HeyGen.
- HeyGen-качество — по-прежнему аренда NVIDIA GPU (LatentSync 1.6 / EchoMimicV3 / HeyGem).
  При регулярном продакшене окупается отдельный мини-ПК с RTX 4090 под HeyGem — Mac Studio
  остаётся мозгом (LLM+TTS), NVIDIA-бокс — рендер-фермой.

### Рекомендуемая конфигурация пайплайна

```
Mac Studio M3 Ultra 256 ГБ:
  LLM:  gpt-oss-120b (интерактив) + Qwen3-235B-A22B (финальные тексты, batch)
  TTS:  Qwen3-TTS 1.7B через mlx-audio (клон голоса RU/EN, 5× реального времени)
  Черновой предпросмотр липсинка: LivePortrait (MPS) + Wav2Lip
Рендер финального видео: облачный RTX 4090/A10 (~$0.3–0.7/час) c LatentSync 1.6,
  либо HeyGem на отдельной NVIDIA-машине
```

---

## Источники

Полные списки ссылок — в отчётах исследования:

- LLM: MacRumors/AppleInsider (Ollama→MLX, март 2026), [gpt-oss](https://github.com/openai/gpt-oss),
  famstack.dev и tensorfoundry.io (бенчмарки MLX vs GGUF), MacStories (Mac Studio, Qwen3-235B).
- TTS: [mlx-audio](https://github.com/Blaizzy/mlx-audio), [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS),
  [Chatterbox](https://github.com/resemble-ai/chatterbox), [CosyVoice](https://github.com/FunAudioLLM/CosyVoice),
  arXiv:2505.17589 (CosyVoice 3, русский в оценке).
- Липсинк: [LatentSync](https://github.com/bytedance/LatentSync) (+ Discussion #340 про Mac),
  [LivePortrait PR #143 (macOS)](https://github.com/KwaiVGI/LivePortrait/pull/143),
  [SadTalker issue #526 (MPS)](https://github.com/OpenTalker/SadTalker/issues/526),
  [EchoMimicV3](https://github.com/antgroup/echomimic_v3), [Hallo3](https://github.com/fudan-generative-vision/hallo3),
  [HeyGem.ai](https://github.com/GuijiAI/HeyGem.ai), [LiveTalking](https://github.com/lipku/LiveTalking).

Все цифры скорости (ток/с, RTF) — из комьюнити-бенчмарков; зависят от конкретного чипа,
версии рантайма и длины контекста, воспринимать как ориентир.
